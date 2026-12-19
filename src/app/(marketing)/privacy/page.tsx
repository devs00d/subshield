import {
  LegalPage,
  type LegalSection,
} from "@/components/marketing/legal-page"
import { APP_NAME, pageMetadata } from "@/lib/site"

export const metadata = pageMetadata(
  "/privacy",
  `Privacy Policy · ${APP_NAME}`,
  `What data ${APP_NAME} collects, how it is used, and who processes it.`
)

const SECTIONS: LegalSection[] = [
  {
    title: "What we collect",
    body: [
      "From account holders: your email address, company name and settings.",
      "About subcontractors: the company name, trade, contact name, email, phone number and notes that our customers enter.",
      "Certificates: the files that are uploaded, and the details read from them, such as insurers, policy numbers, limits and dates.",
      "Records of use: the emails we send, who reviewed a certificate, and basic technical logs such as IP addresses.",
    ],
  },
  {
    title: "How we use it",
    body: [
      `We use this data to run ${APP_NAME}: to sign you in, request and read certificates, check them against requirements, send reminders, bill subscriptions, and keep the service secure. We do not sell personal data or use it for advertising.`,
      "If you are a subcontractor, the company that sent you an upload link decides how your certificate is used. Its staff can see what you upload.",
    ],
  },
  {
    title: "Automated reading of certificates",
    body: [
      "Uploaded certificates are sent to Anthropic, whose AI model returns the details as text. A person at the company that asked for the certificate approves or rejects it.",
    ],
  },
  {
    title: "Companies that process data for us",
    body: [
      "Supabase stores the database, files and sign-in accounts. Vercel hosts the application. Anthropic reads certificates. Resend delivers email. Stripe handles payments: card details go directly to Stripe and we never see them.",
      "We share data with others only when the law requires it, or if the business is transferred.",
    ],
  },
  {
    title: "Cookies",
    body: [
      "We only use cookies that keep you signed in. Upload links need no cookies and no account.",
    ],
  },
  {
    title: "Keeping and deleting data",
    body: [
      "We keep data while the account exists, including after a trial or subscription ends, so you can pick up where you left off. You can ask us to delete your account and its data at any time.",
      "Depending on where you live, you may also have the right to get a copy of your data or correct it. If you are a subcontractor, please ask the company that requested your certificate first.",
    ],
  },
  {
    title: "Security",
    body: [
      "Data is encrypted in transit. Each company can only reach its own records, certificate files open through links that expire after a few minutes, and upload links work once and expire after 14 days.",
    ],
  },
  {
    title: "Changes",
    body: [
      "If we change this policy in an important way, we will tell account owners by email.",
    ],
  },
]

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="December 19, 2026"
      sections={SECTIONS}
    />
  )
}
