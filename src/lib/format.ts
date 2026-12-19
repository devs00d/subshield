// Timestamps are shown in US Eastern so the server and browser render the same text.
const timestampFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "America/New_York",
})
const dateTimeFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/New_York",
})
const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
})
const isoDateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York",
})
const moneyFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
})

/** For `timestamptz` columns. */
export const formatTimestamp = (value: string) =>
  timestampFormat.format(new Date(value))

/** For `timestamptz` columns, with the time of day. */
export const formatDateTime = (value: string) =>
  `${dateTimeFormat.format(new Date(value))} ET`

/** For `date` columns ("2026-03-01"), which have no time zone. */
export const formatDate = (value: string) =>
  dateFormat.format(new Date(`${value}T00:00:00Z`))

/** Today in US Eastern as "YYYY-MM-DD", comparable with `date` columns. */
export const todayIso = () => isoDateFormat.format(new Date())

export const formatMoney = (value: number) => moneyFormat.format(value)
