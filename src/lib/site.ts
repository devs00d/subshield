import type { Metadata } from "next"

export const APP_NAME = "SubShield"

/** Shown on the landing page. Must match the Stripe price in STRIPE_PRICE_ID. */
export const MONTHLY_PRICE = "$39.99"

/** Server only, read at build time. Shown in the footer and on the legal pages. */
export const supportEmail = () => process.env.SUPPORT_EMAIL || null

/**
 * Public address for canonical links and the sitemap. Read at build time, so it
 * falls back to Vercel's production domain instead of failing the build.
 */
export function siteUrl() {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  return (
    process.env.APP_URL?.replace(/\/+$/, "") ||
    (vercel ? `https://${vercel}` : "http://localhost:3000")
  )
}

/** Every page search engines should list. */
export const PUBLIC_PAGES = [
  "/",
  "/alternatives/mycoi",
  "/guides/subcontractor-coi-tracking",
  "/terms",
  "/privacy",
] as const

/** Title, description and canonical link for a public page. */
export function pageMetadata(
  path: (typeof PUBLIC_PAGES)[number],
  title: string,
  description: string
): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: APP_NAME },
  }
}
