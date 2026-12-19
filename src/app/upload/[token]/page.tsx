import type { Metadata } from "next"

import { PortalUpload } from "@/app/upload/[token]/portal-upload"
import { describeRequirements } from "@/lib/requirements"
import { APP_NAME } from "@/lib/site"
import { getOrgNameForToken, resolveUploadToken } from "@/lib/upload-links"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Upload your certificate",
  robots: { index: false, follow: false },
  // The URL contains the token, so it must not leak through the Referer header.
  referrer: "no-referrer",
}

export default async function UploadPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const link = await resolveUploadToken(token)
  const orgName = link?.orgName ?? (await getOrgNameForToken(token))
  const requirements = link?.template
    ? describeRequirements(link.template, link.orgName)
    : []

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 py-6">
      {orgName && (
        <header className="pb-6 font-semibold wrap-anywhere">{orgName}</header>
      )}
      <main className="grid flex-1 grid-cols-1 content-start gap-6">
        {link ? (
          <PortalUpload token={token} orgName={link.orgName}>
            <div className="grid gap-2">
              <h1 className="text-xl font-semibold">
                Upload your certificate of insurance
              </h1>
              <p className="text-muted-foreground wrap-anywhere">
                For {link.companyName}
              </p>
            </div>
            {requirements.length > 0 && (
              <section className="grid gap-2">
                <h2 className="font-medium">Your certificate should show</h2>
                <ul className="grid list-disc gap-1 pl-5">
                  {requirements.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </section>
            )}
          </PortalUpload>
        ) : (
          <div className="grid gap-2 py-12 text-center">
            <h1 className="text-xl font-semibold">This link has expired</h1>
            <p className="text-muted-foreground wrap-anywhere">
              Ask {orgName ?? "the company that sent it"} for a new one.
            </p>
          </div>
        )}
      </main>
      <footer className="pt-8 text-center text-xs text-muted-foreground">
        Powered by {APP_NAME}
      </footer>
    </div>
  )
}
