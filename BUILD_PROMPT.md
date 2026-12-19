# COI Tracker MVP: Master Build Prompt

> Paste everything below the line into Claude Code or Cursor. Before that, save `0001_init.sql` as `supabase/migrations/0001_init.sql` in the repo.

---

You are a senior full-stack engineer building a production-quality MVP of a B2B SaaS called **COI Tracker** (rename it freely). Work in the phases listed at the end. Finish each phase completely, run typecheck and lint, and summarize what you did before starting the next one. Ask before adding any dependency not listed here.

## 1. Product

General contractors and property managers ("the org") have to collect a **Certificate of Insurance (COI)** from every subcontractor or vendor ("sub") and make sure it stays valid. In the US this is usually an ACORD 25 PDF. The app:

1. Sends each sub a **magic upload link**. Subs never create an account.
2. Uses an LLM to **extract** insurer, policy numbers, limits and dates from the uploaded PDF or photo.
3. Has an org user **review and approve** the extracted data. Policies only count after approval.
4. **Emails reminders** to subs before policies expire, each with a fresh upload link, and shows the org who is compliant.

Paying users: 1–5 office staff per org. Price: $49–99/month. Optimize for speed and clarity, not configurability.

## 2. Stack (do not substitute)

- Next.js 15 App Router, TypeScript strict, Server Components and Server Actions
- Tailwind + shadcn/ui, lucide-react icons
- Supabase: Postgres, Auth (email magic link / OTP for org users), Storage. Use `@supabase/ssr`.
- Zod for every input and for the LLM output
- Resend + React Email for email
- Anthropic API for extraction. It accepts PDFs and images directly. Model name comes from env `EXTRACTION_MODEL`.
- Vercel hosting + Vercel Cron
- Stripe Checkout + Customer Portal + webhook (Phase 6 only)

Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `EXTRACTION_MODEL`, `RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL`, `CRON_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID`. Create `.env.example` listing all of them.

## 3. Database

The schema is in `supabase/migrations/0001_init.sql`. Treat it as the source of truth and generate types with `supabase gen types`. Key rules:

- Every table is scoped by `org_id`, and RLS uses `is_org_member(org_id)`.
- `policies` rows are inserted **only** when a certificate is approved.
- Use the `current_policies` view to get the policy in force per sub and coverage type.
- `notifications` has a partial unique index so the same reminder is never sent twice. Insert with `on conflict do nothing` and only send the email if the insert went through.
- New orgs are created with the `create_organization(name)` RPC.

Create two Supabase clients: `lib/supabase/server.ts` (user session, RLS applies) and `lib/supabase/admin.ts` (service role). **Only** import `admin.ts` from route handlers, server actions and cron code that cannot run with a user session. Add `import 'server-only'` to it.

## 4. Magic upload link flow (most important part, test it thoroughly)

**Create a link** (`lib/upload-links.ts`)
- `createUploadRequest(subcontractorId, createdBy | null)`:
  - token = `crypto.randomBytes(32).toString('base64url')`
  - store `sha256(token)` as hex in `upload_requests.token_hash` with `expires_at = now + 14 days`
  - set `revoked_at = now()` on any earlier unused, unrevoked links for that sub
  - return the URL `${APP_URL}/upload/${token}`. The raw token is never stored or logged.
- `resolveUploadToken(token)`: hash it and find a row where `used_at is null and revoked_at is null and expires_at > now()`. Join the sub, org and requirement template. Return null if nothing is found. Use the admin client.

**Send a link**: Server Action `sendUploadRequest(subId)` creates the link, emails the sub (template "Upload your certificate of insurance for {org name}") and logs a notification of kind `upload_request`.

**Public page** `app/upload/[token]/page.tsx` (no auth, mobile-first, `noindex`)
- Invalid, expired or used token: show a friendly page saying "This link has expired. Ask {org name} for a new one" (show the org name only when the token resolved to a real row). Never reveal why the link failed.
- Valid token: show the org name, the sub's company name and the requirements in plain English (for example "General Liability: $1,000,000 per occurrence / $2,000,000 aggregate", "Workers' Comp required", "{org name} must be listed as Additional Insured"), then a dropzone for 1–3 files (PDF/JPG/PNG, max 10 MB each), a Submit button and a success state.

**Upload endpoint** `app/api/upload/[token]/route.ts` (POST, multipart)
1. Resolve the token again. Reject with 404 if it is invalid.
2. Check each file: size ≤ 10 MB, count ≤ 3, and the **real type from magic bytes** (`%PDF`, JPEG `FFD8FF`, PNG `89504E47`). Ignore the client-sent MIME type.
3. Upload to bucket `certificates` at `{org_id}/{sub_id}/{uuid}.{ext}` with the admin client.
4. Insert a `certificates` row (`source='portal'`, `status='processing'`) for each file.
5. Set `upload_requests.used_at = now()`.
6. Run extraction for each certificate after responding (`after()` from `next/server`). Return 200 at once.
7. Basic abuse protection: reject if the request has already been used, and cap the body size.

## 5. AI extraction (`lib/extraction.ts`)

- Download the file with the admin client and send it to the Anthropic API as a document (PDF) or image block.
- The prompt asks for JSON matching this Zod schema, with nulls for anything unreadable and no guessing:

```ts
const Extracted = z.object({
  insured_name: z.string().nullable(),
  certificate_holder: z.string().nullable(),
  producer: z.string().nullable(),
  policies: z.array(z.object({
    coverage_type: z.enum(['general_liability','auto_liability','umbrella','workers_comp','professional','other']),
    insurer_name: z.string().nullable(),
    policy_number: z.string().nullable(),
    effective_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    expiration_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    each_occurrence: z.number().nullable(),
    aggregate: z.number().nullable(),
    additional_insured: z.boolean().nullable(),
    waiver_of_subrogation: z.boolean().nullable(),
  })),
  warnings: z.array(z.string()),
});
```

- On success: save `extracted_json` and set `status='pending_review'`.
- On failure (API error or Zod failure, after 1 retry): save `extraction_error` and still set `status='pending_review'` so a person can type the values in by hand.
- Then email every org member: "New certificate from {sub} is ready to review" (kind `certificate_received`).

## 6. Compliance logic (`lib/compliance.ts`, pure function with unit tests in Vitest)

`computeCompliance(template, currentPolicies, today) → { status, issues: string[] }`

- Required coverages: GL if `gl_each_occurrence_min` is set, auto if `auto_combined_single_min` is set, umbrella if `umbrella_each_occurrence_min` is set, WC if `workers_comp_required`.
- Status, from worst to best. Return the worst that applies and list every issue:
  1. `missing`: the sub has no approved certificate at all
  2. `expired`: a required coverage's current policy has `expiration_date < today`
  3. `non_compliant`: a required coverage is missing, a limit is below the minimum, or additional insured / waiver is required but false or null
  4. `expiring`: a required policy expires within 30 days
  5. `compliant`
- If no template is assigned, use the org's default template.
- Write tests for each status and for the boundary days (0, 7, 30).

## 7. Reminder cron

`app/api/cron/reminders/route.ts`, scheduled daily at 15:00 UTC in `vercel.json`. Reject the request unless the header is `Authorization: Bearer ${CRON_SECRET}`.

For every `current_policies` row of an active (not archived) sub:
- expires in ≤ 30 days → `expiring_30`; ≤ 7 days → `expiring_7`; already expired → `expired`
- Use the notifications unique index to send each kind only once per policy. When the insert succeeds, create a fresh upload link (`createdBy = null`) and email the sub: "Your {coverage} policy expires on {date}. Upload your renewed certificate here."
- Afterwards, send each org with changes a single **digest** email listing the subs that just turned expiring or expired.
- The job must be idempotent and handle errors per sub. One failure must not stop the rest.

## 8. The 4 core screens (org side, behind auth)

Layout: left sidebar (Dashboard, Review queue with a count badge, Settings), top bar with org name and user menu. Clean, dense, desktop-first, but usable on mobile. Status colors: compliant = green, expiring = amber, expired / non_compliant / missing = red, all as shadcn `Badge`.

### Screen 1: Dashboard `/dashboard`
- Stat cards: Compliant, Expiring in 30 days, Expired / Non-compliant, Missing. Clicking a card filters the table.
- Table of subs: company, trade, status badge, next expiry date, last request sent, actions (Send request, View). Search by name, filter by status, sort by next expiry.
- Buttons: **Add subcontractor** (dialog: company, trade, contact name, email, phone, requirement template, plus a "Send upload request now" checkbox that is checked by default) and **Import CSV** (columns company_name, contact_email, contact_name, trade, contact_phone; show a preview with row errors before inserting).
- Empty state: "Add your first subcontractor" with both buttons.

### Screen 2: Subcontractor detail `/subs/[id]`
- Header: company name, status badge, list of compliance issues, buttons **Send upload request**, **Upload on their behalf** (manual upload goes through the same extraction, with `source='manual'`), Edit, Archive.
- Contact card and assigned requirement template (changeable).
- "Current coverage" table built from `current_policies`: coverage, insurer, policy #, limits, AI/WOS flags, expiry, with each value that fails a requirement highlighted in red.
- Certificate history: date, source, status, reviewer, and a link to view or review.
- Activity timeline from `notifications`.

### Screen 3: Review certificate `/review/[certificateId]` (plus the queue at `/review`)
- `/review`: list of `pending_review` certificates, oldest first.
- Split view: **left**, the document from a signed URL valid for 10 minutes (`<iframe>` for PDF, `<img>` for images, with zoom). **Right**, an editable form pre-filled from `extracted_json`. Policies can be added and removed. Each field shows the requirement next to it, and failing values are flagged live using `computeCompliance`. Show AI warnings and any extraction error at the top.
- A warning appears if `insured_name` doesn't roughly match the sub's company name.
- **Approve**: in one server action, insert the `policies` rows, set the certificate to `approved` with `reviewed_by` and `reviewed_at`, then go to the next item in the queue.
- **Reject**: requires a reason, sets `rejected`, emails the sub the reason with a fresh upload link (kind `certificate_rejected`).
- Keyboard shortcuts: `A` approve, `R` reject, `J`/`K` next and previous.

### Screen 4: Public sub upload portal `/upload/[token]`
- As specified in section 4. No app chrome, only the org name and a small "Powered by COI Tracker" footer.
- Large tap targets, works with the phone camera (`accept="application/pdf,image/*"` with `capture` left off so subs can choose a file or a photo), upload progress per file, a clear success screen ("Thanks, {org name} will review your certificate").

**Secondary (keep minimal):** `/settings` for org name, reply-to email, requirement templates (CRUD, one default), team members (invite by email), and billing (Phase 6). `/onboarding` for first sign-in: ask for the company name, call `create_organization`, then go to the dashboard.

## 9. Security checklist (verify every item before calling the MVP done)
- [ ] No anon access to any table. The portal only goes through server routes.
- [ ] The service role client is never imported into client components (`server-only`).
- [ ] Only token hashes are stored. Raw tokens never appear in logs or analytics.
- [ ] Every server action re-checks org membership, so RLS is not the only defence.
- [ ] File type is checked from magic bytes, plus size and count limits.
- [ ] Documents are only served through short-lived signed URLs.
- [ ] The cron route requires `CRON_SECRET`.
- [ ] The Stripe webhook checks the signature.
- [ ] Email content escapes user-provided strings.

## 10. Build phases
1. **Scaffold**: Next.js, Tailwind, shadcn, Supabase clients, auth (magic link sign-in), onboarding and `create_organization`, app shell with sidebar. Apply the migration and generate types.
2. **Subs**: Dashboard (without real statuses yet), add/edit/archive sub, CSV import, sub detail page.
3. **Magic link and portal**: `upload-links.ts`, send-request action and email, public upload page, upload endpoint, storage. Test expired, used and revoked tokens.
4. **Extraction and review**: `extraction.ts`, review queue, review screen with approve/reject, `compliance.ts` with tests, real statuses on the dashboard and detail page.
5. **Reminders**: cron route, reminder and digest emails, activity timeline.
6. **Billing**: Stripe Checkout with a 14-day trial (use `organizations.trial_ends_at`), Customer Portal, webhook updating `stripe_subscription_status`. After the trial ends with no active subscription, the app goes read-only: no new requests and no reminders, with a banner.
7. **Polish**: empty states, loading skeletons, error toasts, seed script with a demo org and 10 sample subs, README covering setup and deploy.

## 11. Out of scope for the MVP (do not build)
Umbrella limits counting toward GL, per-project requirements, endorsement document checks, SMS, broker portals, integrations with Procore and similar tools, audit exports, multi-language support.
