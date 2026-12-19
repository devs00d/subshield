import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Text,
} from "react-email"

import { APP_NAME } from "@/lib/site"

export const textStyle = {
  fontSize: 15,
  lineHeight: "24px",
  color: "#171717",
}

/** React escapes every value, so names and reasons are safe to include. */
export function EmailLayout({
  preview,
  heading,
  button,
  footnote,
  children,
}: {
  preview: string
  heading: string
  button: { label: string; url: string }
  footnote?: string
  children: React.ReactNode
}) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: "#ffffff", fontFamily: "sans-serif" }}>
        <Container style={{ maxWidth: 520, padding: 24 }}>
          <Heading as="h1" style={{ fontSize: 20, color: "#171717" }}>
            {heading}
          </Heading>
          {children}
          <Button
            href={button.url}
            style={{
              backgroundColor: "#171717",
              borderRadius: 8,
              color: "#ffffff",
              fontSize: 15,
              padding: "12px 20px",
            }}
          >
            {button.label}
          </Button>
          <Text style={{ ...textStyle, fontSize: 13, color: "#525252" }}>
            {footnote} If the button does not work, open this address:{" "}
            <Link href={button.url} style={{ wordBreak: "break-all" }}>
              {button.url}
            </Link>
          </Text>
          <Text style={{ ...textStyle, fontSize: 13, color: "#525252" }}>
            Sent with {APP_NAME}
          </Text>
        </Container>
      </Body>
    </Html>
  )
}
