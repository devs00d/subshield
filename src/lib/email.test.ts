import { afterEach, expect, it, vi } from "vitest"

import { ExpirationReminderEmail } from "@/emails/expiration-reminder"
import { sendEmail } from "@/lib/email"

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

const send = () =>
  sendEmail({
    to: "sub@example.com",
    subject: "Renew",
    replyTo: null,
    devLink: "https://link",
    react: ExpirationReminderEmail({
      orgName: "Acme",
      companyName: "Sub Co",
      lines: ["Your Umbrella policy expires on Jun 20, 2026."],
      url: "https://link",
    }),
  })

it("prints the email in development when RESEND_API_KEY is empty", async () => {
  vi.stubEnv("RESEND_API_KEY", "")
  vi.stubEnv("NODE_ENV", "development")
  const log = vi.spyOn(console, "log").mockImplementation(() => {})
  expect(await send()).toBeNull()
  const output = log.mock.calls[0][0]
  expect(output).toContain("To: sub@example.com")
  expect(output).toContain("Link: https://link")
  expect(output).toContain("Your Umbrella policy expires on Jun 20, 2026.")
})

it("never prints in production", async () => {
  vi.stubEnv("RESEND_API_KEY", "")
  vi.stubEnv("NODE_ENV", "production")
  const log = vi.spyOn(console, "log").mockImplementation(() => {})
  await expect(send()).rejects.toThrow("RESEND_API_KEY")
  expect(log).not.toHaveBeenCalled()
})
