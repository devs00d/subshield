import Link from "next/link"

import {
  Article,
  ArticleSection,
  ArticleTable,
} from "@/components/marketing/article"
import { APP_NAME, pageMetadata } from "@/lib/site"

const TITLE =
  "How to Track Subcontractor Certificates of Insurance Without Spreadsheets"

export const metadata = pageMetadata(
  "/guides/subcontractor-coi-tracking",
  TITLE,
  "What to check on a subcontractor's certificate of insurance, when to ask for a new one, and how to stop chasing renewals by hand."
)

const CHECKS = [
  [
    "Insured name",
    "Matches the company on your subcontract, including LLC or Inc.",
    "The certificate is for a sister company or an old name",
  ],
  [
    "Policy dates",
    "Every policy covers the dates the sub is on your job",
    "General liability is current, but workers' comp ran out last month",
  ],
  [
    "Limits",
    "Each one meets the minimum in your subcontract",
    "$500,000 per occurrence when you asked for $1,000,000",
  ],
  [
    "Additional insured",
    "The box is marked for you, and you have the endorsement",
    "You are only listed as the certificate holder",
  ],
  [
    "Waiver of subrogation",
    "Marked on each policy where your contract requires it",
    "Marked for general liability but not workers' comp",
  ],
  [
    "Workers' comp",
    "Active, or the sub has a valid exemption where your state allows one",
    "The section is blank and nobody asked why",
  ],
]

export default function CoiTrackingGuidePage() {
  return (
    <Article
      title={TITLE}
      intro="Collecting a certificate is the easy part. The trouble starts months later, when a policy expires mid-project and nobody notices. Here is a simple process that holds up, with or without software."
    >
      <ArticleSection title="The short version">
        <ol>
          <li>Write down the coverage you require, once, for every sub.</li>
          <li>Get the certificate before the sub starts work.</li>
          <li>Check it against your requirements, not just for a signature.</li>
          <li>Record the expiration date of each policy, not each document.</li>
          <li>Ask for the renewal 30 days before the first one expires.</li>
          <li>Decide in advance what happens when a policy lapses.</li>
        </ol>
      </ArticleSection>

      <ArticleSection title="Why it matters">
        <p>
          If a subcontractor causes damage or someone gets hurt and their policy
          has lapsed, the claim can land on you and your insurer. It can also
          cost you without any accident: when your own workers&apos; comp or
          liability policy is audited, the insurer may charge you premium for
          subs who can&apos;t show they had coverage.
        </p>
      </ArticleSection>

      <ArticleSection title="What to check on each certificate">
        <p>
          Most certificates arrive on a one-page form called the ACORD 25. These
          are the parts worth reading every time.
        </p>
        <ArticleTable
          columns={["Field", "What you want to see", "Common problem"]}
          rows={CHECKS}
        />
        <h3>Certificate holder is not the same as additional insured</h3>
        <p>
          Being named in the certificate holder box means you received the
          document. It does not give you any coverage. For that, your company
          has to be an additional insured under the policy, which is done
          through an endorsement. If it matters on your job, ask for a copy of
          the endorsement.
        </p>
        <h3>A certificate is a snapshot</h3>
        <p>
          It shows the coverage on the day it was issued. A policy can be
          canceled the next week, and you may not be told. For high-risk work,
          call the agent listed on the certificate to confirm it.
        </p>
      </ArticleSection>

      <ArticleSection title="What limits should you require?">
        <p>
          $1,000,000 per occurrence and $2,000,000 aggregate for general
          liability is a common starting point, with workers&apos; comp as your
          state requires. Your contract with the owner may ask for more, and
          riskier trades such as roofing often justify it. Have your insurance
          broker set the numbers. They know what your own policy expects from
          your subs.
        </p>
      </ArticleSection>

      <ArticleSection title="Where spreadsheets break down">
        <p>
          A spreadsheet works for five or ten subs. These are the usual signs
          that it has stopped working:
        </p>
        <ul>
          <li>
            <strong>It doesn&apos;t remind anyone.</strong> Somebody has to open
            it, sort by date and write the emails.
          </li>
          <li>
            <strong>One row hides several dates.</strong> General liability,
            auto and workers&apos; comp often expire in different months.
          </li>
          <li>
            <strong>The files live somewhere else.</strong> The sheet says
            &quot;received&quot;, but the PDF is in somebody&apos;s inbox.
          </li>
          <li>
            <strong>&quot;Received&quot; isn&apos;t &quot;checked&quot;.</strong>{" "}
            A certificate with limits that are too low looks the same as a good
            one.
          </li>
        </ul>
        <h3>If you are keeping the spreadsheet for now</h3>
        <p>
          Use one row per policy instead of one per sub. Give it these columns:
          company, contact email, policy type, insurer, limit, expiration date,
          additional insured (yes or no), date checked, and a link to the file.
          Sort by expiration date and set a weekly calendar reminder to look at
          the next 30 days.
        </p>
      </ArticleSection>

      <ArticleSection title="How to do it without the spreadsheet">
        <p>
          This is what we built {APP_NAME} for. It follows the same steps, with
          the manual parts taken out:
        </p>
        <ol>
          <li>
            <strong>Import your list.</strong> Save your spreadsheet as a CSV
            file with company_name and contact_email columns, and upload it.
          </li>
          <li>
            <strong>Send a link.</strong> The sub opens it on their phone and
            uploads a PDF or photo. There is no account to create.
          </li>
          <li>
            <strong>Confirm the values.</strong> AI fills in the insurers, limits
            and dates, and anything below your minimums turns red. You compare
            them with the document and approve.
          </li>
          <li>
            <strong>Let the reminders run.</strong> Subs get an email 30 days
            before a policy expires, again at 7 days, and once it has expired,
            each with a fresh upload link.
          </li>
        </ol>
        <p>
          {APP_NAME} does not contact insurers or review endorsements, so keep
          doing that yourself for high-risk work. Comparing tools? See{" "}
          <Link href="/alternatives/mycoi">
            how {APP_NAME} compares with myCOI
          </Link>
          .
        </p>
      </ArticleSection>

      <ArticleSection title="Common questions">
        <h3>How often should I ask for a new certificate?</h3>
        <p>
          Whenever any policy on it expires, which is usually once a year per
          policy. Ask about 30 days ahead, because the sub&apos;s agent often
          can&apos;t issue the new one until the renewal is done.
        </p>
        <h3>What should I do when a sub&apos;s insurance has expired?</h3>
        <p>
          Many contractors keep the sub off site and hold payment until a
          current certificate arrives. Check that your subcontract allows it
          before you do, and apply the rule to everyone.
        </p>
        <h3>How long should I keep old certificates?</h3>
        <p>
          Keep them after the job ends, because claims can arrive years later.
          The time limit for construction claims varies by state, so ask your
          attorney or broker how long is enough.
        </p>
        <p className="text-sm text-muted-foreground">
          This guide is general information, not insurance or legal advice.
        </p>
      </ArticleSection>
    </Article>
  )
}
