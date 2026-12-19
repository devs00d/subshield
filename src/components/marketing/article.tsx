import { TrialButton } from "@/components/marketing/trial-button"
import { MONTHLY_PRICE } from "@/lib/site"

/** Layout for guides and comparison pages, ending with a trial offer. */
export function Article({
  title,
  intro,
  children,
}: {
  title: string
  intro: string
  children: React.ReactNode
}) {
  return (
    <article>
      <header className="bg-blue-950 text-white">
        <div className="mx-auto grid max-w-3xl justify-items-start gap-5 px-4 py-14 sm:px-6 sm:py-20">
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
            {title}
          </h1>
          <p className="text-lg text-pretty text-blue-100">{intro}</p>
          <TrialButton variant="secondary" />
        </div>
      </header>
      <div className="mx-auto grid max-w-3xl grid-cols-1 gap-12 px-4 py-14 sm:px-6">
        {children}
        <section className="grid justify-items-start gap-4 rounded-xl border p-6 sm:p-8">
          <h2 className="text-2xl font-semibold tracking-tight">
            Try it with your own subcontractors
          </h2>
          <p className="text-pretty text-muted-foreground">
            Free for 14 days, no credit card required. After that it is{" "}
            {MONTHLY_PRICE} a month for unlimited subcontractors, and you can
            cancel anytime.
          </p>
          <TrialButton variant="default" />
        </section>
      </div>
    </article>
  )
}

export function ArticleSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="grid grid-cols-1 gap-4 leading-7 [&_a]:underline [&_a]:underline-offset-4 [&_h3]:mt-2 [&_h3]:font-medium [&_li]:pl-1 [&_ol]:grid [&_ol]:list-decimal [&_ol]:gap-2 [&_ol]:pl-6 [&_p]:text-pretty [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-2 [&_ul]:pl-6">
      <h2 className="text-2xl font-semibold tracking-tight text-balance">
        {title}
      </h2>
      {children}
    </section>
  )
}

/** The first column labels each row. Scrolls sideways on narrow screens. */
export function ArticleTable({
  columns,
  rows,
}: {
  columns: string[]
  rows: string[][]
}) {
  return (
    <div className="overflow-x-auto rounded-lg border" tabIndex={0}>
      <table className="w-full min-w-xl text-left text-sm leading-6">
        <thead className="border-b bg-muted/50">
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col" className="px-4 py-3 font-medium">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map(([label, ...cells]) => (
            <tr key={label} className="align-top">
              <th scope="row" className="px-4 py-3 font-medium">
                {label}
              </th>
              {cells.map((cell, index) => (
                <td key={index} className="px-4 py-3">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
