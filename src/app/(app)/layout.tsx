import { BillingBanner } from "@/components/app-shell/billing-banner"
import { MobileNav } from "@/components/app-shell/mobile-nav"
import { NavLinks } from "@/components/app-shell/nav-links"
import { UserMenu } from "@/components/app-shell/user-menu"
import { Logo } from "@/components/logo"
import { Toaster } from "@/components/toaster"
import { requireOrg } from "@/lib/auth"
import { createClient } from "@/lib/supabase/server"

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, org, readOnly } = await requireOrg()

  const supabase = await createClient()
  const { count } = await supabase
    .from("certificates")
    .select("id", { count: "exact", head: true })
    .eq("org_id", org.id)
    .eq("status", "pending_review")
  const reviewCount = count ?? 0

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r bg-sidebar md:flex">
        <Logo className="h-14 px-5" />
        <div className="px-3 py-2">
          <NavLinks reviewCount={reviewCount} />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background px-4 md:px-6">
          <MobileNav reviewCount={reviewCount} />
          <span className="min-w-0 truncate text-sm font-medium">
            {org.name}
          </span>
          <div className="ml-auto">
            <UserMenu email={user.email ?? "Account"} />
          </div>
        </header>
        <BillingBanner
          readOnly={readOnly}
          status={org.stripe_subscription_status}
        />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
      <Toaster />
    </div>
  )
}
