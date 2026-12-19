import { Text } from "react-email"

import { EmailLayout, textStyle } from "@/emails/layout"

export function UploadRequestEmail({
  orgName,
  companyName,
  requirements,
  url,
}: {
  orgName: string
  companyName: string
  requirements: string[]
  url: string
}) {
  return (
    <EmailLayout
      preview={`${orgName} needs a current certificate from ${companyName}.`}
      heading="Upload your certificate of insurance"
      button={{ label: "Upload certificate", url }}
      footnote="This link works once and expires in 14 days."
    >
      <Text style={textStyle}>
        {orgName} needs a current certificate of insurance from {companyName}.
        You don&apos;t need an account.
      </Text>
      {requirements.length > 0 && (
        <>
          <Text style={{ ...textStyle, marginBottom: 4 }}>It should show:</Text>
          <ul style={{ ...textStyle, marginTop: 0, paddingLeft: 20 }}>
            {requirements.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      )}
    </EmailLayout>
  )
}
