# SubShield

Collects certificates of insurance from subcontractors and keeps them valid.
The full spec and build phases are in `BUILD_PROMPT.md`. All 7 phases are done.

## Setup

Use Node 22.9+ (20.17+ also works).

1. `npm install`
2. Create a Supabase project. Copy its URL, anon key and service role key into `.env.local`
   (`.env.example` lists every variable).
3. Apply every file in `supabase/migrations`, in order: paste each into the Supabase SQL editor, or run
   `npx supabase login`, `npx supabase init`, `npx supabase link` and `npx supabase db push`.
4. In Supabase, under Authentication > URL Configuration, set the Site URL to `http://localhost:3000`
   and add `http://localhost:3000/**` to the redirect URLs. Add the production URL when you deploy.
5. `npm run dev`

### Sign-in links that work on any device (recommended)

Supabase's default email link only works in the browser that requested it. To lift that limit, set the link
in both the **Magic Link** and **Confirm signup** templates (Authentication > Email Templates) to:

```html
<a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}">Sign in</a>
```

### Email

Set `RESEND_API_KEY` and `EMAIL_FROM` (an address on a domain verified in Resend) to send real emails.
While `RESEND_API_KEY` is empty, `npm run dev` prints each email and its link in the server console, and
subcontractor pages show a **Copy upload link** button. Production builds never print links.

### Reading certificates

Set `ANTHROPIC_API_KEY` to read uploads with Claude. `EXTRACTION_MODEL` is optional and defaults to
`claude-opus-5-5`. While the key is empty, `npm run dev` fills in sample values that are labeled as such.
Production never invents values: the review screen opens with blank fields to fill in by hand.

### Expiration reminders

`vercel.json` calls `/api/cron/reminders` every day at 15:00 UTC. Set `CRON_SECRET` to a long random string,
locally and in Vercel: without it, every call is rejected. Each policy gets at most one reminder at 30 days,
one at 7 days and one after it expires, so running the job twice is safe. To run it by hand:

```sh
curl -H "Authorization: Bearer YOUR_CRON_SECRET" http://localhost:3000/api/cron/reminders
```

### Billing

Leave the Stripe variables empty to work without billing: in `npm run dev`, nothing is locked when a trial ends.
A production build always enforces the 14-day trial. After it, an org without a subscription is read-only:
it can't change anything, and it sends no requests or reminders. Subcontractors can still use links they already have.

1. In Stripe, create a product with a monthly price of $39.99, the amount shown on the landing page
   (`MONTHLY_PRICE` in `src/lib/site.ts`). Set `STRIPE_PRICE_ID` to the price id (`price_...`) and
   `STRIPE_SECRET_KEY` to the secret key.
2. Save the settings under Billing > Customer portal once. Stripe refuses to open the portal before that.
3. Add a webhook endpoint for `https://YOUR_DOMAIN/api/stripe/webhook` with the events
   `checkout.session.completed` and `customer.subscription.created`, `updated`, `deleted`, `paused` and `resumed`.
   Set `STRIPE_WEBHOOK_SECRET` to its signing secret. Locally, run
   `stripe listen --forward-to localhost:3000/api/stripe/webhook` and use the secret it prints.

### Demo data

`npm run seed -- you+demo@example.com` creates a demo company with 10 subcontractors in every status. Use an address
that doesn't have a company yet, then sign in with it.

### Storage

`0001_init.sql` creates the bucket. To create it by hand: name `certificates`, private, 10 MB file size
limit, allowed types `application/pdf`, `image/jpeg`, `image/png`.

Browsers send files straight to Storage through signed URLs, so uploads are not held to Vercel's 4.5 MB request
limit. Files from uploads that were never submitted stay in the bucket without a certificate.

## Deploy to Vercel

1. Import the repository in Vercel and add every variable from `.env.example`, with `APP_URL` set to the
   production URL and `SUPPORT_EMAIL` to the address customers can write to. `vercel.json` sets up the daily reminder job.
2. Apply all migrations to the production Supabase project.
3. Add the production URL in Supabase under Authentication > URL Configuration, and set up custom SMTP there:
   Supabase's built-in sender is limited to a few sign-in emails per hour.
4. Verify your sending domain in Resend, and create the Stripe webhook as described above.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm test` | Unit tests |
| `npm run seed -- EMAIL` | Create a demo company |
| `npm run db:types` | Regenerate database types from the linked Supabase project |
