import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select"

export type TemplateOption = { id: string; name: string; is_default: boolean }

/** The empty value means "follow the org's default template", even if it changes later. */
export function TemplateSelect({
  templates,
  ...props
}: { templates: TemplateOption[] } & React.ComponentProps<
  typeof NativeSelect
>) {
  const defaultName = templates.find((template) => template.is_default)?.name

  return (
    <NativeSelect {...props}>
      <NativeSelectOption value="">
        {defaultName ? `Company default (${defaultName})` : "Company default"}
      </NativeSelectOption>
      {templates.map((template) => (
        <NativeSelectOption key={template.id} value={template.id}>
          {template.name}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  )
}
