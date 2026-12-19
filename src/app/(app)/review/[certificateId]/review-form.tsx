"use client"

import { Plus, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useId, useState, useTransition } from "react"

import { approveCertificate } from "@/app/(app)/review/actions"
import { RejectDialog } from "@/app/(app)/review/[certificateId]/reject-dialog"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select"
import {
  namesRoughlyMatch,
  policySchema,
  type Extracted,
  type PolicyInput,
} from "@/lib/certificate-data"
import {
  computeCompliance,
  mergePolicies,
  requirementFor,
  type CoveragePolicy,
} from "@/lib/compliance"
import { formatMoney } from "@/lib/format"
import { COVERAGE_LABELS } from "@/lib/requirements"
import type { Enums, Tables } from "@/lib/supabase/database.types"
import { cn } from "@/lib/utils"

type Answer = "" | "yes" | "no"
type TextField =
  | "insurer_name"
  | "policy_number"
  | "effective_date"
  | "expiration_date"
  | "each_occurrence"
  | "aggregate"
type AnswerField = "additional_insured" | "waiver_of_subrogation"

/** Form state keeps text exactly as typed. `toPolicy` converts it. */
type Row = { key: number; coverage_type: Enums<"coverage_type"> } & Record<
  TextField,
  string
> &
  Record<AnswerField, Answer>

const LIMIT_LABELS: Partial<
  Record<Enums<"coverage_type">, { each: string; aggregate: string }>
> = {
  auto_liability: { each: "Combined single limit", aggregate: "Aggregate" },
  workers_comp: { each: "Each accident", aggregate: "Disease policy limit" },
}

const toAnswer = (value: boolean | null): Answer =>
  value === null ? "" : value ? "yes" : "no"
const fromAnswer = (value: Answer) => (value === "" ? null : value === "yes")
const toAmount = (value: number | null) =>
  value === null ? "" : value.toLocaleString("en-US")
/** Blank is null. Anything that is not a number becomes NaN, which fails validation. */
const fromAmount = (value: string) => {
  const digits = value.replace(/[$,\s]/g, "")
  return digits === "" ? null : Number(digits)
}

const emptyRow = (key: number): Row => ({
  key,
  coverage_type: "general_liability",
  insurer_name: "",
  policy_number: "",
  effective_date: "",
  expiration_date: "",
  each_occurrence: "",
  aggregate: "",
  additional_insured: "",
  waiver_of_subrogation: "",
})

const toRow = (policy: Extracted["policies"][number], key: number): Row => ({
  key,
  coverage_type: policy.coverage_type,
  insurer_name: policy.insurer_name ?? "",
  policy_number: policy.policy_number ?? "",
  effective_date: policy.effective_date ?? "",
  expiration_date: policy.expiration_date ?? "",
  each_occurrence: toAmount(policy.each_occurrence),
  aggregate: toAmount(policy.aggregate),
  additional_insured: toAnswer(policy.additional_insured),
  waiver_of_subrogation: toAnswer(policy.waiver_of_subrogation),
})

const toPolicy = (row: Row): PolicyInput => ({
  coverage_type: row.coverage_type,
  insurer_name: row.insurer_name,
  policy_number: row.policy_number,
  effective_date: row.effective_date || null,
  expiration_date: row.expiration_date,
  each_occurrence: fromAmount(row.each_occurrence),
  aggregate: fromAmount(row.aggregate),
  additional_insured: fromAnswer(row.additional_insured),
  waiver_of_subrogation: fromAnswer(row.waiver_of_subrogation),
})

/** An unreadable amount counts as unknown while checking requirements. */
const toCoverage = (policy: PolicyInput): CoveragePolicy => ({
  ...policy,
  each_occurrence: Number.isNaN(policy.each_occurrence)
    ? null
    : policy.each_occurrence,
  aggregate: Number.isNaN(policy.aggregate) ? null : policy.aggregate,
})

export function ReviewForm({
  certificateId,
  companyName,
  extracted,
  extractionError,
  template,
  currentPolicies,
  today,
  previousHref,
  nextHref,
}: {
  certificateId: string
  companyName: string
  extracted: Extracted | null
  extractionError: string | null
  template: Tables<"requirement_templates"> | undefined
  currentPolicies: CoveragePolicy[]
  today: string
  previousHref: string | null
  nextHref: string | null
}) {
  const router = useRouter()
  const [rows, setRows] = useState<Row[]>(() =>
    extracted?.policies.length ? extracted.policies.map(toRow) : [emptyRow(0)]
  )
  const [dirty, setDirty] = useState(false)
  const [showErrors, setShowErrors] = useState(false)
  const [error, setError] = useState<string>()
  const [rejecting, setRejecting] = useState(false)
  const [pending, startTransition] = useTransition()

  const policies = rows.map(toPolicy)
  const result = computeCompliance(
    template,
    mergePolicies(
      currentPolicies,
      policies.filter((policy) => policy.expiration_date).map(toCoverage)
    ),
    today
  )

  function changeRows(next: Row[]) {
    setDirty(true)
    setRows(next)
  }

  function approve() {
    setError(undefined)
    if (rows.length === 0) {
      setError("Add at least one policy.")
      return
    }
    if (policies.some((policy) => !policySchema.safeParse(policy).success)) {
      setShowErrors(true)
      setError("Fix the highlighted fields first.")
      return
    }
    startTransition(async () => {
      const outcome = await approveCertificate(certificateId, policies)
      if ("error" in outcome) setError(outcome.error)
      else router.push(outcome.next)
    })
  }

  function go(href: string | null) {
    if (!href) return
    if (dirty && !window.confirm("Leave without saving your changes?")) return
    router.push(href)
  }

  // Runs after every render so the handler always sees the current form.
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      const key = event.key.toLowerCase()
      if (
        !["a", "r", "j", "k"].includes(key) ||
        pending ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        (event.target as Element).closest("input, textarea, select") ||
        document.querySelector("[role=dialog], [role=menu]")
      ) {
        return
      }
      event.preventDefault()
      if (key === "a") approve()
      if (key === "r") setRejecting(true)
      if (key === "j") go(nextHref)
      if (key === "k") go(previousHref)
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  })

  const insuredName = extracted?.insured_name

  return (
    <div className="grid grid-cols-1 content-start gap-4">
      {extractionError && (
        <Notice tone="red">
          {extractionError} Enter the values by hand from the document.
        </Notice>
      )}
      {insuredName && !namesRoughlyMatch(insuredName, companyName) && (
        <Notice tone="red">
          The insured on this certificate is <strong>{insuredName}</strong>, not{" "}
          {companyName}. Check that it belongs to the right company.
        </Notice>
      )}
      {extracted && extracted.warnings.length > 0 && (
        <Notice tone="amber">
          <ul className="grid gap-1">
            {extracted.warnings.map((warning, index) => (
              <li key={index}>{warning}</li>
            ))}
          </ul>
        </Notice>
      )}

      {extracted && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          {[
            ["Insured", extracted.insured_name],
            ["Certificate holder", extracted.certificate_holder],
            ["Producer", extracted.producer],
          ].map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="wrap-anywhere">{value ?? "—"}</dd>
            </div>
          ))}
        </dl>
      )}

      {rows.map((row, index) => (
        <PolicyFields
          key={row.key}
          row={row}
          number={index + 1}
          template={template}
          today={today}
          showErrors={showErrors}
          onChange={(change) =>
            changeRows(
              rows.map((other) =>
                other.key === row.key ? { ...other, ...change } : other
              )
            )
          }
          onRemove={() =>
            changeRows(rows.filter((other) => other.key !== row.key))
          }
        />
      ))}
      <Button
        variant="outline"
        className="w-fit"
        onClick={() =>
          changeRows([
            ...rows,
            emptyRow(Math.max(-1, ...rows.map((row) => row.key)) + 1),
          ])
        }
      >
        <Plus aria-hidden />
        Add policy
      </Button>

      <div className="sticky bottom-0 grid gap-3 border-t bg-background py-4">
        <div className="grid gap-1 text-sm">
          <div className="flex items-center gap-2">
            After approval: <StatusBadge status={result.status} />
          </div>
          {result.issues.length > 0 && (
            <ul className="max-h-24 list-disc overflow-y-auto pl-5 text-muted-foreground">
              {result.issues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          )}
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={approve} disabled={pending}>
            {pending ? "Approving…" : "Approve"}
            <Shortcut>A</Shortcut>
          </Button>
          <Button
            variant="destructive"
            onClick={() => setRejecting(true)}
            disabled={pending}
          >
            Reject
            <Shortcut>R</Shortcut>
          </Button>
          <div className="ml-auto flex gap-2">
            <Button
              variant="outline"
              onClick={() => go(previousHref)}
              disabled={pending || !previousHref}
            >
              Previous
              <Shortcut>K</Shortcut>
            </Button>
            <Button
              variant="outline"
              onClick={() => go(nextHref)}
              disabled={pending || !nextHref}
            >
              Next
              <Shortcut>J</Shortcut>
            </Button>
          </div>
        </div>
      </div>

      <RejectDialog
        certificateId={certificateId}
        companyName={companyName}
        suggestedReason={result.issues.map((issue) => `${issue}.`).join("\n")}
        open={rejecting}
        onOpenChange={setRejecting}
        onDone={(next) => {
          router.push(next)
          router.refresh()
        }}
      />
    </div>
  )
}

function PolicyFields({
  row,
  number,
  template,
  today,
  showErrors,
  onChange,
  onRemove,
}: {
  row: Row
  number: number
  template: Tables<"requirement_templates"> | undefined
  today: string
  showErrors: boolean
  onChange: (change: Partial<Row>) => void
  onRemove: () => void
}) {
  const id = useId()
  const policy = toPolicy(row)
  const requirement = requirementFor(template, row.coverage_type)
  const limits = LIMIT_LABELS[row.coverage_type]

  // A far-off date stands in for a blank one, so the other values are still checked.
  const { failures } = computeCompliance(
    template,
    [
      {
        ...toCoverage(policy),
        expiration_date: policy.expiration_date || "9999-12-31",
      },
    ],
    today
  )
  const fails = (name: string) =>
    failures.some(
      (failure) =>
        failure.coverage === row.coverage_type && failure.field === name
    )
  const invalid = showErrors ? policySchema.safeParse(policy).error : undefined

  function field(
    name: TextField | AnswerField | "coverage_type",
    label: string,
    requirementText: string | null,
    control: (props: {
      id: string
      "aria-invalid": boolean
      "aria-describedby": string | undefined
    }) => React.ReactNode
  ) {
    const error = invalid?.issues.find((i) => i.path[0] === name)?.message
    const red = Boolean(error) || fails(name)
    const hint = error ?? requirementText
    return (
      <div className="grid content-start gap-1.5">
        <Label htmlFor={`${id}-${name}`}>{label}</Label>
        {control({
          id: `${id}-${name}`,
          "aria-invalid": red,
          "aria-describedby": hint ? `${id}-${name}-hint` : undefined,
        })}
        {hint && (
          <p
            id={`${id}-${name}-hint`}
            className={cn(
              "text-xs",
              red ? "text-destructive" : "text-muted-foreground"
            )}
          >
            {hint}
          </p>
        )}
      </div>
    )
  }

  const input = (
    name: TextField,
    label: string,
    requirementText: string | null = null,
    props: React.ComponentProps<typeof Input> = {}
  ) =>
    field(name, label, requirementText, (aria) => (
      <Input
        {...aria}
        {...props}
        autoComplete="off"
        value={row[name]}
        onChange={(event) => onChange({ [name]: event.target.value })}
      />
    ))

  const answer = (
    name: AnswerField,
    label: string,
    required: boolean | undefined
  ) =>
    field(name, label, required ? "Required" : null, (aria) => (
      <NativeSelect
        {...aria}
        className="w-full"
        value={row[name]}
        onChange={(event) => onChange({ [name]: event.target.value as Answer })}
      >
        <NativeSelectOption value="">Unknown</NativeSelectOption>
        <NativeSelectOption value="yes">Yes</NativeSelectOption>
        <NativeSelectOption value="no">No</NativeSelectOption>
      </NativeSelect>
    ))

  const atLeast = (minimum: number | null | undefined) =>
    minimum == null ? null : `Required: ${formatMoney(minimum)} or more`

  return (
    <fieldset className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
      <legend className="sr-only">Policy {number}</legend>
      <div className="flex items-start gap-2 sm:col-span-2">
        <div className="flex-1">
          {field(
            "coverage_type",
            "Coverage",
            requirement ? "Required coverage" : null,
            (aria) => (
              <NativeSelect
                {...aria}
                className="w-full"
                value={row.coverage_type}
                onChange={(event) =>
                  onChange({
                    coverage_type: event.target
                      .value as Enums<"coverage_type">,
                  })
                }
              >
                {Object.entries(COVERAGE_LABELS).map(([value, label]) => (
                  <NativeSelectOption key={value} value={value}>
                    {label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )
          )}
        </div>
        <Button variant="ghost" size="icon" onClick={onRemove}>
          <Trash2 aria-hidden />
          <span className="sr-only">Remove policy {number}</span>
        </Button>
      </div>
      {input("insurer_name", "Insurer")}
      {input("policy_number", "Policy number")}
      {input("effective_date", "Effective date", null, { type: "date" })}
      {input(
        "expiration_date",
        "Expiration date",
        fails("expiration_date") ? "Expired" : null,
        { type: "date" }
      )}
      {input(
        "each_occurrence",
        limits?.each ?? "Each occurrence",
        atLeast(requirement?.eachOccurrence),
        { inputMode: "decimal" }
      )}
      {input(
        "aggregate",
        limits?.aggregate ?? "Aggregate",
        atLeast(requirement?.aggregate),
        { inputMode: "decimal" }
      )}
      {answer(
        "additional_insured",
        "Additional insured",
        requirement?.additionalInsured
      )}
      {answer(
        "waiver_of_subrogation",
        "Waiver of subrogation",
        requirement?.waiverOfSubrogation
      )}
    </fieldset>
  )
}

function Notice({
  tone,
  children,
}: {
  tone: "red" | "amber"
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "rounded-lg border p-3 text-sm wrap-anywhere",
        tone === "red"
          ? "border-red-300 bg-red-50"
          : "border-amber-300 bg-amber-50"
      )}
    >
      {children}
    </div>
  )
}

const Shortcut = ({ children }: { children: string }) => (
  <kbd aria-hidden className="font-sans text-xs opacity-60">
    {children}
  </kbd>
)
