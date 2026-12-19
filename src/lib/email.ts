import "server-only"

import { render } from "react-email"
import { Resend } from "resend"

export const isEmailConfigured = () => Boolean(process.env.RESEND_API_KEY)

/** Throws if sending is certain to fail. Development works without Resend. */
export function assertEmailReady() {
  if (!isEmailConfigured() && process.env.NODE_ENV !== "production") return
  for (const name of ["RESEND_API_KEY", "EMAIL_FROM"]) {
    if (!process.env[name]) {
      throw new Error(`Missing environment variable: ${name}`)
    }
  }
}

/**
 * Sends an email through Resend and returns its message id. Throws on failure.
 *
 * Without RESEND_API_KEY in development, it prints the email and
 * `devLink` to the server console instead and returns null. Production never does this, because the
 * link contains a secret token that must not end up in logs.
 */
export async function sendEmail({
  to,
  subject,
  replyTo,
  react,
  devLink,
}: {
  to: string
  subject: string
  replyTo: string | null
  react: React.ReactElement
  devLink: string
}) {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Missing environment variable: RESEND_API_KEY")
    }
    const text = await render(react, { plainText: true })
    console.log(
      `\n[email not sent: RESEND_API_KEY is empty]\nTo: ${to}\nSubject: ${subject}\nLink: ${devLink}\n\n${text}\n`
    )
    return null
  }

  const from = process.env.EMAIL_FROM
  if (!from) throw new Error("Missing environment variable: EMAIL_FROM")

  const { data, error } = await new Resend(apiKey).emails.send({
    from,
    to,
    subject,
    react,
    ...(replyTo && { replyTo }),
  })
  if (error) throw new Error(`Resend: ${error.name}: ${error.message}`)
  return data.id
}
