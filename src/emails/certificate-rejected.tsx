import { Text } from "react-email"

import { EmailLayout, textStyle } from "@/emails/layout"

export function CertificateRejectedEmail({
  orgName,
  companyName,
  reason,
  url,
}: {
  orgName: string
  companyName: string
  reason: string
  url: string
}) {
  return (
    <EmailLayout
      preview={`${orgName} could not accept the certificate from ${companyName}.`}
      heading="Your certificate needs a change"
      button={{ label: "Upload a new certificate", url }}
      footnote="This link works once and expires in 14 days."
    >
      <Text style={textStyle}>
        {orgName} reviewed the certificate of insurance from {companyName} and
        could not accept it for this reason:
      </Text>
      <Text style={{ ...textStyle, fontWeight: 600, whiteSpace: "pre-wrap" }}>
        {reason}
      </Text>
      <Text style={textStyle}>
        Ask your insurance agent for an updated certificate, then upload it
        here.
      </Text>
    </EmailLayout>
  )
}
