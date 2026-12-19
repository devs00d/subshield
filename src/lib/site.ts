export const APP_NAME = "SubShield"

/** Shown on the landing page. Must match the Stripe price in STRIPE_PRICE_ID. */
export const MONTHLY_PRICE = "$39.99"

/** Server only, read at build time. Shown in the footer and on the legal pages. */
export const supportEmail = () => process.env.SUPPORT_EMAIL || null
