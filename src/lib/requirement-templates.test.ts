import { describe, expect, it } from "vitest"

import { templateSchema } from "@/lib/requirement-templates"

const form = (changes = {}) => ({
  name: " Roofers ",
  gl_each_occurrence_min: "$1,000,000",
  gl_aggregate_min: "",
  auto_combined_single_min: "",
  umbrella_each_occurrence_min: "",
  ...changes,
})

describe("templateSchema", () => {
  it("reads amounts, blanks and checkboxes", () => {
    expect(
      templateSchema.parse(form({ workers_comp_required: "on" }))
    ).toEqual({
      name: "Roofers",
      gl_each_occurrence_min: 1_000_000,
      gl_aggregate_min: null,
      auto_combined_single_min: null,
      umbrella_each_occurrence_min: null,
      workers_comp_required: true,
      additional_insured_required: false,
      waiver_of_subrogation_required: false,
    })
  })

  it.each(["0", "-5", "1.5", "1e6", "abc", "1000000000000"])(
    "rejects the amount %s",
    (auto_combined_single_min) => {
      const result = templateSchema.safeParse(form({ auto_combined_single_min }))
      expect(result.success).toBe(false)
    }
  )

  it("rejects an aggregate without a per-occurrence minimum", () => {
    const result = templateSchema.safeParse(
      form({ gl_each_occurrence_min: "", gl_aggregate_min: "2000000" })
    )
    expect(result.error?.issues[0].path).toEqual(["gl_each_occurrence_min"])
  })
})
