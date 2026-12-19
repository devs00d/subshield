import { Text } from "react-email"

import { EmailLayout, textStyle } from "@/emails/layout"

export function ExpirationReminderEmail({
  orgName,
  companyName,
  lines,
  url,
}: {
  orgName: string
  companyName: string
  /** One sentence per policy, such as "Your Umbrella policy expires on Mar 1, 2026." */
  lines: string[]
  url: string
}) {
  return (
    <EmailLayout
      preview={lines[0]}
      heading="Your certificate of insurance needs renewing"
      button={{ label: "Upload renewed certificate", url }}
      footnote="This link works once and expires in 14 days. It replaces any earlier link."
    >
      {lines.map((line) => (
        <Text key={line} style={{ ...textStyle, fontWeight: 600 }}>
          {line}
        </Text>
      ))}
      <Text style={textStyle}>
        {orgName} needs a current certificate from {companyName}. Upload your
        renewed certificate here. You don&apos;t need an account.
      </Text>
    </EmailLayout>
  )
}
