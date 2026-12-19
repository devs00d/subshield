import { Check } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { ReviewPreview } from "@/components/marketing/product-preview"
import { ScrollReveal } from "@/components/marketing/scroll-reveal"
import { StatusPreview } from "@/components/marketing/status-preview"
import { Button } from "@/components/ui/button"
import { APP_NAME, MONTHLY_PRICE } from "@/lib/site"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: {
    absolute: `${APP_NAME}: insurance certificate tracking for contractors`,
  },
}

const STEPS = [
  {
    title: "Send a magic upload link",
    body: "Your subcontractor opens it on any phone or computer and uploads a PDF or photo. No account, no password.",
  },
  {
    title: "AI reads the COI and flags shortfalls",
    body: "Limits, dates and insurers are filled in and checked against your requirements. You confirm them next to the document.",
  },
  {
    title: "Renewals get chased before expiry",
    body: "Subcontractors get an email 30 days before a policy expires, again at 7 days, and once it has expired. Each has a fresh upload link.",
  },
]

const INCLUDED = [
  "Unlimited subcontractors",
  "AI certificate extraction",
  "Automated expiration reminders",
  "14-day free trial",
  "Cancel anytime",
]

/** Lifts the card and makes its border glow. */
const HOVER_CARD =
  "transition duration-300 hover:-translate-y-1 hover:border-blue-400 hover:shadow-xl hover:shadow-blue-500/15"

function TrialButton({
  variant,
}: Pick<React.ComponentProps<typeof Button>, "variant">) {
  return (
    <Button asChild variant={variant} className="h-12 px-6 text-base duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:ring-4 hover:shadow-blue-500/25 hover:ring-blue-400/30 active:translate-y-0">
      <Link href="/login">Start 14-day free trial</Link>
    </Button>
  )
}

export default function LandingPage() {
  return (
    <>
      <ScrollReveal />
      <section className="bg-linear-to-b from-blue-950 from-70% to-background to-70%">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-4 pt-14 sm:px-6 sm:pt-20">
          <div className="grid justify-items-start gap-6 text-white">
            <h1 className="max-w-4xl animate-reveal text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
              Never get stuck with an uninsured subcontractor again
            </h1>
            <p className="max-w-2xl animate-reveal text-lg text-pretty text-blue-100 [animation-delay:100ms]">
              Subcontractors upload their insurance certificates through a link,
              with no login. AI reads the limits and dates for you to approve,
              and renewal reminders go out on their own.
            </p>
            <div className="flex animate-reveal flex-wrap items-center gap-x-5 gap-y-3 [animation-delay:200ms]">
              <TrialButton variant="secondary" />
              <p className="text-sm text-blue-100">No credit card required</p>
            </div>
          </div>
          <div className="animate-reveal [animation-delay:300ms]">
            <StatusPreview />
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 pt-24 sm:px-6">
        <div data-reveal className="grid gap-3">
          <h2 className="max-w-2xl text-3xl font-semibold tracking-tight text-balance">
            Catch the $500,000 policy when you asked for $1,000,000
          </h2>
          <p className="max-w-2xl text-pretty text-muted-foreground">
            The certificate and the extracted values sit side by side. Anything
            below your requirements turns red, and nothing counts until you
            approve it.
          </p>
        </div>
        <div data-reveal>
          <ReviewPreview />
        </div>
      </section>

      <section
        id="how-it-works"
        className="mx-auto max-w-6xl scroll-mt-8 px-4 pt-24 sm:px-6"
      >
        <h2 data-reveal className="text-3xl font-semibold tracking-tight">
          How it works
        </h2>
        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              data-reveal
              style={{ "--reveal-delay": `${index * 100}ms` } as React.CSSProperties}
              className={cn("rounded-xl border p-6", HOVER_CARD)}
            >
              <span
                aria-hidden
                className="text-3xl font-semibold text-blue-950 tabular-nums"
              >
                {index + 1}
              </span>
              <h3 className="mt-3 text-lg font-medium">{step.title}</h3>
              <p className="mt-2 text-pretty text-muted-foreground">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section
        id="pricing"
        className="mx-auto grid max-w-6xl scroll-mt-8 items-center gap-10 px-4 py-24 sm:px-6 md:grid-cols-2"
      >
        <div data-reveal className="grid gap-3">
          <h2 className="text-3xl font-semibold tracking-tight">
            One plan, one price
          </h2>
          <p className="max-w-md text-pretty text-muted-foreground">
            Try everything free for 14 days. You are only charged if you
            subscribe. If you don&apos;t, your account becomes read-only and
            your data stays.
          </p>
        </div>
        <div
          data-reveal
          className={cn("grid gap-6 rounded-xl border p-6 sm:p-8", HOVER_CARD)}
        >
          <div>
            <p className="text-5xl font-semibold tracking-tight">
              {MONTHLY_PRICE}
              <span className="text-lg font-normal tracking-normal text-muted-foreground">
                /month
              </span>
            </p>
            <p className="mt-2 font-medium">Everything included</p>
          </div>
          <ul className="grid gap-2.5">
            {INCLUDED.map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <Check className="size-4 shrink-0 text-blue-950" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
          <TrialButton variant="default" />
        </div>
      </section>
    </>
  )
}
