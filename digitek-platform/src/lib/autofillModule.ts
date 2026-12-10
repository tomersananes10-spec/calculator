// The replication contract. Adding AI autofill to a new module = implementing
// one AutofillModule<T> object (schema + prompt + validate + preview + apply).
// The generic engine (aiAutofill.ts) and UI (AiAutofillModal.tsx) never change.

/** One field shown in the preview table. */
export interface PreviewRow {
  label: string
  value: string
  /** Optional muted secondary line (e.g. the AI's reasoning). */
  note?: string
}

export interface PreviewGroup {
  title: string
  rows: PreviewRow[]
}

export interface AutofillPreview {
  /** Short human summary of what the AI inferred. */
  summary?: string
  groups: PreviewGroup[]
  /** True when there is nothing meaningful to fill (hide the "fill" button). */
  isEmpty: boolean
}

export interface AutofillModule<T> {
  /** Stable key, e.g. 'takam'. */
  key: string
  /** Modal header. */
  title: string
  /** Textarea placeholder — an example project description. */
  placeholder: string
  /** System instruction built from the module catalog. Lazy so it reads fresh state. */
  systemPrompt: () => string
  /** Gemini responseSchema describing T. */
  responseSchema: Record<string, unknown>
  /** Clamp / drop unknown ids. This is what protects locked catalogs (data.ts). */
  validate: (raw: unknown) => T
  /** Build the preview-table model from validated data. */
  buildPreview: (data: T) => AutofillPreview
  /** THE ONLY state-coupled part. Called only when the user clicks "fill". */
  applyToState: (data: T) => void
  /** 0 = fast extraction (default). */
  thinkingBudget?: number
}
