import {
  LegalPage,
  type LegalSection,
} from "@/components/marketing/legal-page"
import { APP_NAME, MONTHLY_PRICE, pageMetadata } from "@/lib/site"

export const metadata = pageMetadata(
  "/terms",
  `Terms of Service · ${APP_NAME}`,
  `The terms for using ${APP_NAME}, including the free trial, billing and cancellation.`
)

const SECTIONS: LegalSection[] = [
  {
    title: "The service",
    body: [
      `${APP_NAME} helps businesses collect certificates of insurance from their subcontractors and vendors, check them against requirements the business sets, and send renewal reminders. By creating an account or uploading a document, you agree to these terms.`,
      "If you use the service for a company, you confirm that you are allowed to accept these terms for it.",
    ],
  },
  {
    title: "Free trial, price and billing",
    body: [
      `New companies get a 14-day free trial without a payment method. After that, the service costs ${MONTHLY_PRICE} per month, plus any taxes that apply. You are charged only if you subscribe. Subscriptions renew every month until you cancel, and payments are handled by Stripe.`,
      "If you do not subscribe, your account becomes read-only when the trial ends.",
    ],
  },
  {
    title: "Cancellation and refunds",
    body: [
      "You can cancel at any time under Settings > Billing. You keep access until the end of the month you have paid for, and you are not charged again. We do not refund partial months, except where the law requires it.",
    ],
  },
  {
    title: "Not insurance or legal advice",
    body: [
      "Certificates are read by software that can make mistakes. You are responsible for checking the values before you approve them, and for deciding whether a subcontractor's coverage is right for your work.",
      `A certificate of insurance does not guarantee coverage, and policies can be changed or canceled after it is issued. ${APP_NAME} does not contact insurers to verify policies, and is not an insurer, broker or law firm.`,
    ],
  },
  {
    title: "Your responsibilities",
    body: [
      "Only upload documents and contact details you are allowed to share, and only send requests to businesses you work with. Do not misuse the service, try to access other companies' data, or upload anything unlawful or harmful.",
      "Keep access to your email account secure, because sign-in links are sent there.",
    ],
  },
  {
    title: "Your data",
    body: [
      "Your documents and data remain yours. You allow us to store and process them in order to provide the service. The Privacy Policy explains how.",
    ],
  },
  {
    title: "Availability and liability",
    body: [
      "The service is provided as is. We work to keep it available, but we do not promise that it will be uninterrupted or free of errors, or that every reminder email will be delivered.",
      "As far as the law allows, we are not liable for indirect losses, including losses from uninsured or underinsured subcontractors, and our total liability is limited to what you paid us in the 12 months before the claim.",
    ],
  },
  {
    title: "Ending accounts and changes to these terms",
    body: [
      "We may suspend accounts that break these terms. We may also update these terms, and will tell account owners by email before important changes take effect.",
    ],
  },
]

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="December 19, 2026"
      sections={SECTIONS}
    />
  )
}
