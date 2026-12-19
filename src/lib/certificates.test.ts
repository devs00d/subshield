import { beforeEach, describe, expect, it, vi } from "vitest"

import { finishUpload, startUpload } from "@/lib/certificates"
import { MAX_FILE_BYTES } from "@/lib/upload-rules"

const owner = { orgId: "org", subcontractorId: "sub" }
const ID = "0a1b2c3d-0000-4000-8000-00000000000"
const path = (n: number, ext = "pdf") => `org/sub/${ID}${n}.${ext}`

const state = vi.hoisted(() => ({
  stored: {} as Record<string, string>,
  existing: [] as unknown[],
  claimable: true,
  inserted: [] as Record<string, unknown>[],
  insertError: null as { message: string } | null,
  released: false,
}))

/** Just enough of Supabase for the queries in certificates.ts. */
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    storage: {
      from: () => ({
        createSignedUploadUrl: async (path: string) => ({
          data: { signedUrl: `https://storage/${path}` },
          error: null,
        }),
        download: async (path: string) =>
          path in state.stored
            ? { data: new Blob([state.stored[path]]), error: null }
            : { data: null, error: { message: "not found" } },
        remove: async (paths: string[]) => {
          for (const path of paths) delete state.stored[path]
          return { error: null }
        },
      }),
    },
    from: (table: string) =>
      table === "certificates"
        ? {
            select: () => ({
              in: () => ({
                limit: async () => ({ data: state.existing, error: null }),
              }),
            }),
            insert: (rows: Record<string, unknown>[]) => ({
              select: async () => {
                if (state.insertError) {
                  return { data: null, error: state.insertError }
                }
                state.inserted = rows
                return { data: rows.map((_, i) => ({ id: `c${i}` })), error: null }
              },
            }),
          }
        : {
            update: (values: { used_at: string | null }) => {
              const query: Record<string, unknown> = {}
              for (const name of ["is", "gt"]) query[name] = () => query
              query.select = async () => ({
                data: state.claimable ? [{ id: "link" }] : [],
                error: null,
              })
              return {
                eq: () => {
                  if (values.used_at !== null) return query
                  state.released = true
                  return { error: null }
                },
              }
            },
          },
  }),
}))

function post(body: unknown, headers = {}) {
  const text = JSON.stringify(body)
  return new Request("http://localhost", {
    method: "POST",
    body: text,
    headers: { "content-length": String(text.length), ...headers },
  })
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {})
  Object.assign(state, {
    stored: { [path(1)]: "%PDF-1.7", [path(2, "png")]: "MZ" },
    existing: [],
    claimable: true,
    inserted: [],
    insertError: null,
    released: false,
  })
})

describe("startUpload", () => {
  const start = (files: unknown, headers = {}) =>
    startUpload(owner, post({ files }, headers))
  const pdf = { ext: "pdf", size: 5 }

  it("signs one path per file inside the sub's folder", async () => {
    const result = await start([pdf, { ext: "png", size: MAX_FILE_BYTES }])
    if (!result.ok) throw new Error(result.error)
    expect(result.uploads).toHaveLength(2)
    expect(result.uploads[0].path).toMatch(/^org\/sub\/[0-9a-f-]{36}\.pdf$/)
    expect(result.uploads[1].url).toContain(result.uploads[1].path)
  })

  it.each([
    ["no files", []],
    ["four files", [pdf, pdf, pdf, pdf]],
    ["one byte over 10 MB", [{ ext: "pdf", size: MAX_FILE_BYTES + 1 }]],
    ["an empty file", [{ ext: "pdf", size: 0 }]],
    ["another type", [{ ext: "exe", size: 5 }]],
    ["nothing at all", undefined],
  ])("rejects %s", async (_, files) => {
    expect(await start(files)).toMatchObject({ ok: false, status: 400 })
  })

  it("rejects an oversized body from its header", async () => {
    const result = await start([pdf], { "content-length": "1000000" })
    expect(result.ok).toBe(false)
  })
})

describe("finishUpload", () => {
  const finish = (paths: string[], uploadRequestId: string | null = "link") =>
    finishUpload(
      { ...owner, source: "portal", uploadRequestId },
      post({ files: paths.map((path) => ({ path, name: "a\u0000.pdf" })) })
    )

  it("creates a certificate for a stored file", async () => {
    expect(await finish([path(1)])).toEqual({ ok: true, ids: ["c0"] })
    expect(state.inserted).toMatchObject([
      {
        org_id: "org",
        file_path: path(1),
        file_name: "a.pdf",
        mime_type: "application/pdf",
        file_size_bytes: 8,
        status: "processing",
      },
    ])
  })

  it.each([
    ["another sub's file", [`org/other/${ID}1.pdf`]],
    ["a path that climbs out", [`org/sub/../other/${ID}1.pdf`]],
    ["the same file twice", [path(1), path(1)]],
    ["a file that never arrived", [path(9)]],
    ["no files", []],
  ])("rejects %s", async (_, paths) => {
    expect(await finish(paths)).toMatchObject({ ok: false, status: 400 })
    expect(state.inserted).toEqual([])
  })

  it("deletes a file whose bytes are not what it claims", async () => {
    expect(await finish([path(1), path(2, "png")])).toMatchObject({
      ok: false,
      status: 400,
    })
    expect(Object.keys(state.stored)).toEqual([path(1)])
    expect(state.inserted).toEqual([])
  })

  it("rejects files that already have a certificate", async () => {
    state.existing = [{ id: "c" }]
    expect(await finish([path(1)])).toMatchObject({ ok: false, status: 409 })
  })

  it("keeps the files when the link was used a moment ago", async () => {
    state.claimable = false
    expect(await finish([path(1)])).toMatchObject({ ok: false, status: 404 })
    expect(state.stored).toHaveProperty([path(1)])
  })

  it("releases the link when saving fails", async () => {
    state.insertError = { message: "down" }
    await expect(finish([path(1)])).rejects.toThrow("down")
    expect(state.released).toBe(true)
  })
})
