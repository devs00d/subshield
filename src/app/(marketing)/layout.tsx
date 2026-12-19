import Link from "next/link"

import { Logo } from "@/components/logo"
import { Button } from "@/components/ui/button"
import { APP_NAME, supportEmail } from "@/lib/site"

/** Public pages. They are static: the middleware sends signed-in visitors from / to the dashboard. */
export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const email = supportEmail()

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-blue-950 text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link href="/">
            <Logo />
          </Link>
          <nav aria-label="Main" className="ml-auto flex items-center gap-6 text-sm">
            <Link
              href="/#how-it-works"
              className="hidden hover:underline sm:block"
            >
              How it works
            </Link>
            <Link href="/#pricing" className="hidden hover:underline sm:block">
              Pricing
            </Link>
            <Button
              asChild
              variant="outline"
              className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              <Link href="/login">Sign in</Link>
            </Button>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-8 text-sm text-muted-foreground sm:px-6">
          <span className="mr-auto">{APP_NAME}</span>
          <Link
            href="/guides/subcontractor-coi-tracking"
            className="hover:text-foreground"
          >
            COI tracking guide
          </Link>
          <Link href="/alternatives/mycoi" className="hover:text-foreground">
            myCOI alternative
          </Link>
          <Link href="/terms" className="hover:text-foreground">
            Terms
          </Link>
          <Link href="/privacy" className="hover:text-foreground">
            Privacy
          </Link>
          {email && (
            <a href={`mailto:${email}`} className="hover:text-foreground">
              {email}
            </a>
          )}
        </div>
      </footer>
    </div>
  )
}
