/** Upload limits and file checks shared by the browser and the server. */
export const MAX_FILES = 3
export const MAX_FILE_BYTES = 10 * 1024 * 1024

export const UPLOAD_EXTENSIONS = ["pdf", "jpg", "png"] as const

export type UploadType = {
  ext: (typeof UPLOAD_EXTENSIONS)[number]
  mime: string
}

/** Where the browser sends one file: a signed URL, and the path it will have. */
export type UploadTarget = { path: string; url: string }

const SIGNATURES: (UploadType & { bytes: number[] })[] = [
  { ext: "pdf", mime: "application/pdf", bytes: [0x25, 0x50, 0x44, 0x46] },
  { ext: "jpg", mime: "image/jpeg", bytes: [0xff, 0xd8, 0xff] },
  { ext: "png", mime: "image/png", bytes: [0x89, 0x50, 0x4e, 0x47] },
]

/** Detects the real type from the first bytes. File names and MIME types can lie. */
export async function detectUploadType(file: Blob): Promise<UploadType | null> {
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer())
  const match = SIGNATURES.find(({ bytes }) =>
    bytes.every((byte, i) => head[i] === byte)
  )
  return match ? { ext: match.ext, mime: match.mime } : null
}

/** Returns a message for the user, or null if the file is fine. */
export async function checkUploadFile(file: File) {
  if (file.size > MAX_FILE_BYTES) return `${file.name} is larger than 10 MB.`
  if (!(await detectUploadType(file))) {
    return `${file.name} is not a PDF, JPG or PNG.`
  }
  return null
}
