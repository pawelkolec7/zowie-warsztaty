import { defineFunction } from "@zowieteam/functions"
import schema from "./schema.ts"

const DEFAULT_BASE_URL = "https://moodiness-synthesis-quiver.ngrok-free.dev"
const MIN_AGE = 7
const MAX_AGE = 12

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null

const errorCode = (body: unknown): string => {
  const detail = isRecord(body) ? body.detail : null
  return isRecord(detail) && typeof detail.code === "string" ? detail.code : ""
}

export default defineFunction(
  "getChildrenForEbanking",
  "Pobiera dzieci rodzica (przedstawiciela ustawowego) w wieku 7-12 lat, dla których można uruchomić bankowość elektroniczną",
  schema,
  ({ inputs, http, versionValue, interaction }) => {
    const baseUrl = versionValue.get("backendUrl") ?? DEFAULT_BASE_URL
    const response = http.get(
      `${baseUrl}/customers/${encodeURIComponent(inputs.customerId)}/children`,
      { headers: { "ngrok-skip-browser-warning": "1" } }
    )

    if (response.outcome === "failure" && response.status === null) {
      return { status: "backend_error" as const, error: response.error }
    }
    if (response.status === 404 || response.status === 403) {
      const code = errorCode(response.body)
      interaction.log(`children lookup rejected: ${code}`)
      return {
        status: "not_a_guardian" as const,
        reason: code || `HTTP ${response.status}`,
      }
    }
    if (response.outcome !== "success") {
      return {
        status: "backend_error" as const,
        error: `HTTP ${response.status}`,
      }
    }

    const list =
      isRecord(response.body) && Array.isArray(response.body.children)
        ? response.body.children
        : []

    if (list.length === 0) {
      return { status: "no_children" as const }
    }

    const children = list
      .filter(isRecord)
      .filter(
        (c) =>
          typeof c.age === "number" &&
          c.age >= MIN_AGE &&
          c.age <= MAX_AGE
      )
      .map((c) => ({
        childId: String(c.id),
        firstName: String(c.first_name),
        lastName: String(c.last_name),
        age: Number(c.age),
        accountIds: (Array.isArray(c.account_ids) ? c.account_ids : []).map(String),
        hasAccount: Array.isArray(c.account_ids) && c.account_ids.length > 0,
      }))

    if (children.length === 0) {
      return {
        status: "no_children_in_age_range" as const,
        childrenCount: list.length,
      }
    }

    return {
      status: "eligible_found" as const,
      count: children.length,
      children,
      names: children.map((c) => c.firstName).join(", "),
    }
  }
)
