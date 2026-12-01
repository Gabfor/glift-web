export const SESSION_OPTIONS = [
  { value: "5", label: "5 dernières séances" },
  { value: "10", label: "10 dernières séances" },
  { value: "20", label: "20 dernières séances" },
  { value: "30", label: "30 dernières séances" },
  { value: "all", label: "Toutes les séances" },
] as const

export type SessionOptionValue = (typeof SESSION_OPTIONS)[number]["value"]

export const DEFAULT_SESSION_VALUE: SessionOptionValue = "10"

export const isValidSessionOption = (value: unknown): value is SessionOptionValue =>
  typeof value === "string" && SESSION_OPTIONS.some((option) => option.value === value)

export const parseSessionCount = (value: string): number | null => {
  if (value === "all") {
    return null
  }
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 10
}

export const sessionOptionToDb = (value: string): number | null => {
  if (value === "all") {
    return 0
  }
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

export const sessionOptionFromDb = (value: number | null | undefined): SessionOptionValue => {
  if (value === 0) {
    return "all"
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    const asString = String(value)
    if (isValidSessionOption(asString)) {
      return asString
    }
  }
  return DEFAULT_SESSION_VALUE
}
