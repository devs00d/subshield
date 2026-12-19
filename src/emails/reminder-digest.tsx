import { Text } from "react-email"

import { EmailLayout, textStyle } from "@/emails/layout"

export function ReminderDigestEmail({
  subs,
  url,
}: {
  subs: { companyName: string; lines: string[] }[]
  url: string
}) {
  return (
    <EmailLayout
      preview={subs.map((sub) => sub.companyName).join(", ")}
      heading="Expiring and expired insurance"
      button={{ label: "Open dashboard", url }}
    >
      <Text style={textStyle}>
        We emailed these subcontractors today and asked for a renewed
        certificate:
      </Text>
      {subs.map((sub, index) => (
        <Text key={index} style={textStyle}>
          <strong>{sub.companyName}</strong>
          {sub.lines.map((line) => (
            <span key={line}>
              <br />
              {line}
            </span>
          ))}
        </Text>
      ))}
    </EmailLayout>
  )
}
