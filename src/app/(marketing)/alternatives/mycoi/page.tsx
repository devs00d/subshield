import Link from "next/link"

import {
  Article,
  ArticleSection,
  ArticleTable,
} from "@/components/marketing/article"
import { APP_NAME, MONTHLY_PRICE, pageMetadata } from "@/lib/site"

const TITLE = `Best Affordable myCOI Alternative for Small Contractors — ${MONTHLY_PRICE}/mo`

export const metadata = pageMetadata(
  "/alternatives/mycoi",
  TITLE,
  `Compare ${APP_NAME} with myCOI (now illumend) for tracking subcontractor insurance certificates: pricing, setup, features, and who each one suits.`
)

/** Facts about illumend come from illumend.ai. Update the date when rechecking them. */
const CHECKED = "December 19, 2026"

const ROWS = [
  [
    "Price",
    `${MONTHLY_PRICE} a month, unlimited subcontractors`,
    "No price on its website",
  ],
  [
    "How you start",
    "Sign up online, 14-day free trial, no credit card",
    "Schedule a demo",
  ],
  [
    "Built for",
    "Small general contractors and property managers",
    "Teams in construction, real estate, retail, government, healthcare and more",
  ],
  [
    "Who decides if a certificate passes",
    "AI fills in the values, and you approve them next to the document",
    "Its AI decides, and passes on items it can't resolve",
  ],
  [
    "Endorsement review",
    "No. Reads the certificate only",
    "Yes, against your contract requirements",
  ],
  ["Renewal follow-up", "Automatic emails", "Automated"],
  [
    "Integrations",
    "None. Imports subcontractors from a CSV file",
    "Procore, Viewpoint Vista, CMiC, Yardi",
  ],
]

export default function MyCoiAlternativePage() {
  return (
    <Article
      title={TITLE}
      intro={`If you have a few dozen subcontractors and an inbox full of PDFs, you may not need an enterprise compliance platform. ${APP_NAME} collects certificates, checks the limits and dates, and chases renewals for one flat price.`}
    >
      <ArticleSection title="First: myCOI is now illumend">
        <p>
          myCOI&apos;s website now leads to{" "}
          <a href="https://www.illumend.ai/" rel="noopener">
            illumend
          </a>
          , a newer platform from the same company. It says existing myCOI
          customers are being moved over in phases. If you are comparing options
          today, illumend is the product you would be buying, so that is what we
          compare here.
        </p>
      </ArticleSection>

      <ArticleSection title={`${APP_NAME} and myCOI (illumend) side by side`}>
        <ArticleTable
          columns={["", APP_NAME, "myCOI / illumend"]}
          rows={ROWS}
        />
        <p className="text-sm text-muted-foreground">
          Details about illumend come from its public website, checked on{" "}
          {CHECKED}, and may have changed. Ask them for a quote to compare
          costs.
        </p>
      </ArticleSection>

      <ArticleSection title={`When ${APP_NAME} is the better fit`}>
        <ul>
          <li>You want to see the price and start today, without a sales call.</li>
          <li>
            One person in the office handles certificates, along with everything
            else.
          </li>
          <li>
            You track certificates in a spreadsheet now and mostly need the
            collecting, checking and chasing to stop being manual.
          </li>
          <li>
            Your subcontractors won&apos;t create an account. They get a link,
            then upload a PDF or a photo from their phone.
          </li>
        </ul>
      </ArticleSection>

      <ArticleSection title="When illumend is the better fit">
        <p>We would rather you pick the right tool than cancel in a month.</p>
        <ul>
          <li>
            You need endorsements reviewed, not just the certificate.{" "}
            {APP_NAME} reads the additional insured and waiver boxes on the
            certificate, but does not check the endorsement behind them.
          </li>
          <li>
            Compliance status has to flow into Procore, Vista, CMiC or Yardi.
          </li>
          <li>
            Several people need their own logins. {APP_NAME} does not have team
            invites yet.
          </li>
        </ul>
      </ArticleSection>

      <ArticleSection title={`What you get for ${MONTHLY_PRICE} a month`}>
        <ul>
          <li>
            Unlimited subcontractors, each with a private upload link and no
            login.
          </li>
          <li>
            AI that reads insurers, limits and dates from the certificate for you
            to confirm.
          </li>
          <li>
            Checks against your own minimums for general liability, auto,
            umbrella and workers&apos; comp.
          </li>
          <li>
            Reminders to the subcontractor 30 days before a policy expires, again
            at 7 days, and once it has expired.
          </li>
          <li>One dashboard showing who is compliant, expiring or missing.</li>
        </ul>
      </ArticleSection>

      <ArticleSection title="How to switch">
        <ol>
          <li>
            Export your subcontractor list as a CSV file with a company name and
            contact email for each.
          </li>
          <li>Import it and set your insurance requirements.</li>
          <li>
            Send upload requests. Each subcontractor uploads their current
            certificate, and you approve it.
          </li>
        </ol>
        <p>
          Not ready for software? Read{" "}
          <Link href="/guides/subcontractor-coi-tracking">
            how to track subcontractor certificates of insurance
          </Link>
          , including what to check on each one.
        </p>
        <p className="text-sm text-muted-foreground">
          {APP_NAME} is not affiliated with or endorsed by myCOI or illumend.
          Product names belong to their owners.
        </p>
      </ArticleSection>
    </Article>
  )
}
