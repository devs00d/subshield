import { detectUploadType, type UploadTarget } from "@/lib/upload-rules"

const RETRY = "The upload did not finish. Check your connection and try again."

/** Carries a message that is safe to show. */
class UploadError extends Error {}

async function callApi(method: "POST" | "PUT", url: string, body: unknown) {
  const response = await fetch(url, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  })
  const json = await response.json().catch(() => null)
  if (!response.ok) throw new UploadError(json?.error ?? RETRY)
  return json
}

/** fetch() can't report upload progress, so this uses XMLHttpRequest. */
function sendToStorage(
  url: string,
  file: File,
  mime: string,
  onProgress: (fraction: number) => void
) {
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open("PUT", url)
    // The type found in the bytes. The browser's guess can be missing or wrong.
    request.setRequestHeader("content-type", mime)
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total)
    }
    request.onload = () =>
      request.status === 200 ? resolve() : reject(new UploadError(RETRY))
    request.onerror = () => reject(new UploadError(RETRY))
    request.send(file)
  })
}

/**
 * Sends files straight to Storage, so they are not limited by our server's
 * request size. See lib/certificates.ts for the other side. Resolves to an
 * error message or null.
 */
export async function uploadFiles(
  endpoint: string,
  files: File[],
  onProgress: (index: number, fraction: number) => void
) {
  try {
    const types = await Promise.all(files.map(detectUploadType))
    const { uploads }: { uploads: UploadTarget[] } = await callApi(
      "POST",
      endpoint,
      { files: files.map((file, i) => ({ ext: types[i]?.ext, size: file.size })) }
    )
    for (const [index, file] of files.entries()) {
      await sendToStorage(
        uploads[index].url,
        file,
        types[index]?.mime ?? "",
        (fraction) => onProgress(index, fraction)
      )
      onProgress(index, 1)
    }
    await callApi("PUT", endpoint, {
      files: files.map((file, i) => ({
        path: uploads[i].path,
        name: file.name.slice(0, 1000),
      })),
    })
    return null
  } catch (error) {
    return error instanceof UploadError ? error.message : RETRY
  }
}
