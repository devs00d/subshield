import { supportEmail } from "@/lib/site"

export type LegalSection = { title: string; body: string[] }

/** Plain legal text with a contact section, if SUPPORT_EMAIL is set. */
export function LegalPage({
  title,
  updated,
  sections,
}: {
  title: string
  updated: string
  sections: LegalSection[]
}) {
  const email = supportEmail()

  return (
    <article className="mx-auto grid max-w-2xl gap-8 px-4 py-16 sm:px-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Last updated {updated}
        </p>
      </div>
      {sections.map((section) => (
        <section key={section.title} className="grid gap-3 leading-7">
          <h2 className="text-lg font-medium">{section.title}</h2>
          {section.body.map((paragraph) => (
            <p key={paragraph} className="text-pretty">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
      {email && (
        <section className="grid gap-3 leading-7">
          <h2 className="text-lg font-medium">Contact</h2>
          <p>
            Email us at{" "}
            <a href={`mailto:${email}`} className="underline">
              {email}
            </a>
            .
          </p>
        </section>
      )}
    </article>
  )
}
