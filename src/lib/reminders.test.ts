import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { reminderKind, runReminders } from "@/lib/reminders"

type Log = {
  id: string
  subcontractor_id: string
  policy_id: string
  kind: string
  provider_message_id?: string
}

const mocks = vi.hoisted(() => ({
  sendEmail: vi.fn(),
  createUploadRequest: vi.fn(),
  subs: [] as unknown[],
  log: [] as unknown[],
}))

vi.mock("@/lib/email", () => ({
  sendEmail: mocks.sendEmail,
  assertEmailReady: () => {},
}))
vi.mock("@/lib/upload-links", () => ({
  createUploadRequest: mocks.createUploadRequest,
}))
vi.mock("@/lib/members", () => ({
  getMemberEmails: async (orgId: string) => [`office@${orgId}.test`],
}))

/** Just enough of Supabase, including the once-per-policy-and-kind index. */
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from(table: string) {
      if (table === "subcontractors") {
        const query: Record<string, unknown> = {}
        for (const name of ["select", "is", "lte", "in", "order"]) {
          query[name] = () => query
        }
        query.range = async () => ({ data: mocks.subs, error: null })
        return query
      }
      const log = mocks.log as Log[]
      return {
        insert: (row: Omit<Log, "id">) => ({
          select: () => ({
            single: async () => {
              const taken = log.some(
                (l) => l.policy_id === row.policy_id && l.kind === row.kind
              )
              if (taken) return { data: null, error: { code: "23505" } }
              const id = `n${Math.random()}`
              log.push({ id, ...row })
              return { data: { id }, error: null }
            },
          }),
        }),
        update: (values: Partial<Log>) => ({
          in: async (_: string, ids: string[]) => {
            for (const l of log) if (ids.includes(l.id)) Object.assign(l, values)
            return { error: null }
          },
        }),
        delete: () => ({
          in: async (_: string, ids: string[]) => {
            mocks.log = log.filter((l) => !ids.includes(l.id))
            return { error: null }
          },
        }),
      }
    },
  }),
}))

/** `notifications` stays empty on purpose, so the unique index has to do the work. */
const sub = (id: string, orgId: string, expirations: string[]) => ({
  id,
  org_id: orgId,
  company_name: `Company ${id}`,
  contact_email: `${id}@sub.test`,
  org: {
    name: "Acme",
    reply_to_email: "reply@acme.test",
    trial_ends_at: "2026-06-20T00:00:00Z",
    stripe_subscription_status: null as string | null,
  },
  current_policies: expirations.map((expiration_date, index) => ({
    id: `${id}-p${index}`,
    coverage_type: index === 0 ? "general_liability" : "workers_comp",
    expiration_date,
  })),
  notifications: [],
})

const recipients = () => mocks.sendEmail.mock.calls.map(([email]) => email.to)
const run = () => runReminders(Number.POSITIVE_INFINITY)

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-06-15T15:00:00Z") })
  vi.spyOn(console, "error").mockImplementation(() => {})
  mocks.log = []
  mocks.sendEmail.mockReset().mockResolvedValue("message-id")
  mocks.createUploadRequest.mockReset().mockResolvedValue("https://link")
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe("reminderKind", () => {
  it.each([
    ["2026-06-14", "expired"],
    ["2026-06-15", "expiring_7"],
    ["2026-06-22", "expiring_7"],
    ["2026-06-23", "expiring_30"],
    ["2026-07-15", "expiring_30"],
    ["2026-07-16", null],
  ])("%s is %s", (expirationDate, kind) => {
    expect(reminderKind(expirationDate, "2026-06-15")).toBe(kind)
  })
})

describe("runReminders", () => {
  it("emails the sub and the org, and logs the message", async () => {
    mocks.subs = [sub("a", "org1", ["2026-06-20"])]
    expect(await run()).toMatchObject({ emailed: 1, failed: 0 })
    expect(recipients()).toEqual(["a@sub.test", "office@org1.test"])
    expect(mocks.sendEmail.mock.calls[0][0]).toMatchObject({
      subject: "Your General Liability policy expires on Jun 20, 2026",
      replyTo: "reply@acme.test",
      devLink: "https://link",
    })
    expect(mocks.createUploadRequest).toHaveBeenCalledWith("a", null)
    expect(mocks.log).toMatchObject([
      { kind: "expiring_7", provider_message_id: "message-id" },
    ])
  })

  it("sends nothing when it runs again", async () => {
    mocks.subs = [sub("a", "org1", ["2026-06-20"])]
    await run()
    mocks.sendEmail.mockClear()
    mocks.createUploadRequest.mockClear()
    expect(await run()).toMatchObject({ emailed: 0, failed: 0 })
    expect(mocks.sendEmail).not.toHaveBeenCalled()
    expect(mocks.createUploadRequest).not.toHaveBeenCalled()
  })

  it("sends the next kind once the policy gets there", async () => {
    mocks.subs = [sub("a", "org1", ["2026-07-10"])]
    await run()
    vi.setSystemTime(new Date("2026-07-11T15:00:00Z"))
    await run()
    expect((mocks.log as Log[]).map((l) => l.kind)).toEqual([
      "expiring_30",
      "expired",
    ])
  })

  it("covers several policies with one email and one link", async () => {
    mocks.subs = [sub("a", "org1", ["2026-06-20", "2026-06-01"])]
    await run()
    expect(mocks.createUploadRequest).toHaveBeenCalledTimes(1)
    expect(recipients()).toEqual(["a@sub.test", "office@org1.test"])
    expect(mocks.log).toHaveLength(2)
  })

  it("keeps going after a failure and retries it on the next run", async () => {
    mocks.subs = [
      sub("a", "org1", ["2026-06-20"]),
      sub("b", "org1", ["2026-06-20"]),
      sub("c", "org2", ["2026-06-20"]),
    ]
    mocks.sendEmail.mockRejectedValueOnce(new Error("Resend is down"))
    expect(await run()).toMatchObject({ emailed: 2, failed: 1 })
    expect((mocks.log as Log[]).map((l) => l.subcontractor_id)).toEqual([
      "b",
      "c",
    ])
    // One digest per org.
    expect(recipients().filter((to) => to.startsWith("office@"))).toEqual([
      "office@org1.test",
      "office@org2.test",
    ])

    mocks.sendEmail.mockClear()
    expect(await run()).toMatchObject({ emailed: 1, failed: 0 })
    expect(recipients()).toEqual(["a@sub.test", "office@org1.test"])
  })

  it("skips orgs whose trial ended without a subscription", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test")
    const ended = sub("a", "org1", ["2026-06-20"])
    ended.org.trial_ends_at = "2026-06-14T00:00:00Z"
    const paying = sub("b", "org2", ["2026-06-20"])
    paying.org.trial_ends_at = "2026-06-14T00:00:00Z"
    paying.org.stripe_subscription_status = "active"
    mocks.subs = [ended, paying]
    expect(await run()).toMatchObject({ emailed: 1, failed: 0 })
    expect(recipients()).toEqual(["b@sub.test", "office@org2.test"])
  })

  it("leaves subs for the next run when time is up", async () => {
    mocks.subs = [sub("a", "org1", ["2026-06-20"])]
    expect(await runReminders(0)).toMatchObject({ emailed: 0, postponed: 1 })
    expect(mocks.log).toEqual([])
  })
})
