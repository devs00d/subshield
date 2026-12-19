import Link from "next/link"

/** Shown on every page while the org is read-only or a payment has failed. */
export function BillingBanner({
  readOnly,
  status,
}: {
  readOnly: boolean
  status: string | null
}) {
  if (!readOnly && status !== "past_due") return null

  return (
    <div
      role="status"
      className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-950 md:px-6"
    >
      {readOnly ? (
        <>
          {status
            ? "Your subscription is not active."
            : "Your free trial has ended."}{" "}
          Your data is safe, but you can&apos;t make changes, and no requests or
          reminders are sent.
        </>
      ) : (
        "Your last payment failed. Update your payment method to keep your subscription."
      )}{" "}
      <Link href="/settings#billing" className="font-medium underline">
        Go to billing
      </Link>
    </div>
  )
}
