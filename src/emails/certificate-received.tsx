import { Text } from "react-email"

import { EmailLayout, textStyle } from "@/emails/layout"

export function CertificateReceivedEmail({
  companyName,
  url,
}: {
  companyName: string
  url: string
}) {
  return (
    <EmailLayout
      preview={`${companyName} uploaded a certificate of insurance.`}
      heading="A certificate is ready to review"
      button={{ label: "Review certificate", url }}
    >
      <Text style={textStyle}>
        {companyName} has a new certificate of insurance. It counts toward their
        compliance once you approve it.
      </Text>
    </EmailLayout>
  )
}
