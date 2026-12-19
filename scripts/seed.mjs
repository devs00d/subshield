/**
 * Creates a demo company with 10 sample subcontractors, one or more for every
 * status. Usage: npm run seed -- you+demo@example.com
 * Then sign in with that email address.
 */
import { randomUUID } from "node:crypto"

import { createClient } from "@supabase/supabase-js"

// Node 20 and 21 have no WebSocket. supabase-js wants one even though this never opens it.
globalThis.WebSocket ??= class {}

const email = process.argv[2]?.trim().toLowerCase()
if (!email?.includes("@")) {
  console.error("Usage: npm run seed -- you+demo@example.com")
  process.exit(1)
}

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } =
  process.env
if (!url || !key) {
  console.error(
    "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local."
  )
  process.exit(1)
}
const supabase = createClient(url, key, { auth: { persistSession: false } })

/** Returns the data of a Supabase call, or throws. */
async function run(call) {
  const { data, error } = await call
  if (error) throw new Error(error.message)
  return data
}

const dateIn = (days) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)

/** A one-page PDF that says what it is. `text` must not contain ( ) or \. */
function samplePdf(text) {
  const content = `BT /F1 18 Tf 60 700 Td (${text}) Tj ET`
  const objects = [
    "<</Type/Catalog/Pages 2 0 R>>",
    "<</Type/Pages/Kids[3 0 R]/Count 1>>",
    "<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>",
    `<</Length ${content.length}>>stream\n${content}\nendstream`,
    "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>",
  ]
  let pdf = "%PDF-1.4\n"
  const offsets = objects.map((object, i) => {
    const offset = pdf.length
    pdf += `${i + 1} 0 obj${object}endobj\n`
    return String(offset).padStart(10, "0")
  })
  const xref = pdf.length
  pdf += `xref\n0 6\n0000000000 65535 f \n`
  pdf += offsets.map((offset) => `${offset} 00000 n \n`).join("")
  return `${pdf}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`
}

const gl = (days, limit = 1_000_000) => ({
  coverage_type: "general_liability",
  insurer_name: "Hartford Fire Insurance Company",
  policy_number: "83 SBA AB1234",
  effective_date: dateIn(days - 365),
  expiration_date: dateIn(days),
  each_occurrence: limit,
  aggregate: limit * 2,
  additional_insured: true,
  waiver_of_subrogation: true,
})
const wc = (days) => ({
  ...gl(days),
  coverage_type: "workers_comp",
  insurer_name: "Travelers Indemnity Company",
  policy_number: "UB-7K209911",
  aggregate: 1_000_000,
  additional_insured: null,
})

/** `approved` and `pending` are the policies on the sub's certificate. */
const SUBS = [
  { name: "Summit Electric", trade: "Electrical", approved: [gl(240), wc(240)] },
  { name: "Blue Ridge Plumbing", trade: "Plumbing", approved: [gl(180), wc(95)] },
  { name: "Cornerstone Masonry", trade: "Masonry", approved: [gl(310), wc(310)] },
  { name: "Evergreen Landscaping", trade: "Landscaping", approved: [gl(24), wc(200)] },
  { name: "Precision Drywall", trade: "Drywall", approved: [gl(5), wc(5)] },
  { name: "Ironworks Fabrication", trade: "Steel", approved: [gl(-12), wc(150)] },
  { name: "Lakeside Roofing", trade: "Roofing", approved: [gl(200, 500_000), wc(200)] },
  { name: "Northstar HVAC", trade: "HVAC", approved: [gl(160)] },
  { name: "Harbor Painting", trade: "Painting", pending: [gl(300), wc(300)] },
  { name: "Metro Demolition", trade: "Demolition" },
]

async function findOrCreateUser() {
  const created = await supabase.auth.admin.createUser({
    email,
    email_confirm: true,
  })
  if (created.data.user) return created.data.user.id
  if (created.error.code !== "email_exists") throw created.error

  for (let page = 1; ; page++) {
    const { users } = await run(
      supabase.auth.admin.listUsers({ page, perPage: 1000 })
    )
    const user = users.find((u) => u.email === email)
    if (user) return user.id
    if (users.length === 0) throw new Error(`User not found: ${email}`)
  }
}

async function addCertificate(orgId, sub, userId, { name, approved, pending }) {
  const path = `${orgId}/${sub.id}/${randomUUID()}.pdf`
  const pdf = Buffer.from(samplePdf(`Sample certificate for ${name}`))
  await run(
    supabase.storage
      .from("certificates")
      .upload(path, pdf, { contentType: "application/pdf" })
  )
  const certificate = await run(
    supabase
      .from("certificates")
      .insert({
        org_id: orgId,
        subcontractor_id: sub.id,
        source: "portal",
        status: approved ? "approved" : "pending_review",
        file_path: path,
        file_name: "certificate.pdf",
        file_size_bytes: pdf.length,
        mime_type: "application/pdf",
        extracted_json: {
          insured_name: name,
          certificate_holder: "Demo Contracting",
          producer: "Lakeside Insurance Agency",
          policies: approved ?? pending,
          warnings: ["Sample data from the seed script."],
        },
        ...(approved && {
          reviewed_by: userId,
          reviewed_at: new Date().toISOString(),
        }),
      })
      .select("id")
      .single()
  )
  if (!approved) return
  await run(
    supabase.from("policies").insert(
      approved.map((policy) => ({
        ...policy,
        org_id: orgId,
        subcontractor_id: sub.id,
        certificate_id: certificate.id,
      }))
    )
  )
}

const userId = await findOrCreateUser()
const memberships = await run(
  supabase.from("org_members").select("org_id").eq("user_id", userId)
)
if (memberships.length > 0) {
  console.error(
    `${email} already belongs to a company. Use another address, such as you+demo@example.com.`
  )
  process.exit(1)
}

const org = await run(
  supabase
    .from("organizations")
    .insert({ name: "Demo Contracting" })
    .select("id")
    .single()
)
try {
  await run(
    supabase.from("requirement_templates").insert({
      org_id: org.id,
      name: "Standard",
      is_default: true,
      gl_each_occurrence_min: 1_000_000,
      gl_aggregate_min: 2_000_000,
      workers_comp_required: true,
    })
  )
  for (const entry of SUBS) {
    const slug = entry.name.toLowerCase().replaceAll(" ", "-")
    const sub = await run(
      supabase
        .from("subcontractors")
        .insert({
          org_id: org.id,
          company_name: entry.name,
          trade: entry.trade,
          contact_name: "Sam Sample",
          // Resend's test inbox, so reminders to sample subs never bounce.
          contact_email: `delivered+${slug}@resend.dev`,
          contact_phone: "555-0100",
        })
        .select("id")
        .single()
    )
    if (entry.approved || entry.pending) {
      await addCertificate(org.id, sub, userId, entry)
    }
  }
  // Last, so a failed run leaves no half-filled company in anyone's account.
  await run(
    supabase
      .from("org_members")
      .insert({ org_id: org.id, user_id: userId, role: "owner" })
  )
} catch (error) {
  await supabase.from("organizations").delete().eq("id", org.id)
  throw error
}
console.log(`Created Demo Contracting with ${SUBS.length} subcontractors.`)
console.log(`Sign in as ${email} to see it.`)
