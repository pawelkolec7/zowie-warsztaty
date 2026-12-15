import { defineFunction } from "@zowieteam/functions"
import schema from "./schema.ts"

const DEFAULT_BASE_URL = "https://moodiness-synthesis-quiver.ngrok-free.dev"
const PESEL_MESSAGE =
  "Masz zastrzeżony PESEL, nie możemy otworzyć usług Erste Online dla dziecka. Co możesz zrobić? 1. Cofnij zastrzeżenie na stronie internetowej mobywatel.gov.pl, w aplikacji mObywatel lub w urzędzie gminy. 2. Wróć do nas i złóż wniosek ponownie."

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null

const text = (value: unknown, fallback: string): string =>
  typeof value === "string" && value !== "" ? value : fallback

export default defineFunction(
  "checkParentEligibility",
  "Weryfikuje rodzica przed uruchomieniem e-bankowości dziecka: ważność dowodu osobistego, zastrzeżony PESEL i aktualność ankiety",
  schema,
  ({ inputs, http, versionValue }) => {
    const baseUrl = versionValue.get("backendUrl") ?? DEFAULT_BASE_URL
    const response = http.get(
      `${baseUrl}/customers/${encodeURIComponent(inputs.customerId)}/ebanking-eligibility`,
      { headers: { "ngrok-skip-browser-warning": "1" } }
    )

    if (response.outcome === "failure" && response.status === null) {
      return { status: "backend_error" as const, error: response.error }
    }
    if (response.status === 403 || response.status === 404) {
      return { status: "not_a_guardian" as const, reason: `HTTP ${response.status}` }
    }
    if (response.outcome !== "success" || !isRecord(response.body)) {
      return { status: "backend_error" as const, error: `HTTP ${response.status}` }
    }

    const body = response.body
    const message = text(body.message, "")
    if (body.outcome === "ok") return { status: "ok" as const }
    if (body.outcome === "id_update_required") {
      return {
        status: "id_update_required" as const,
        message: text(message, "Dowód osobisty jest nieważny, wymagany ID Update."),
      }
    }
    if (body.outcome === "pesel_restricted") {
      return { status: "pesel_restricted" as const, message: text(message, PESEL_MESSAGE) }
    }
    if (body.outcome === "survey_required") {
      return {
        status: "survey_required" as const,
        message: text(message, "Ankieta rodzica nie jest aktualna."),
      }
    }
    return {
      status: "backend_error" as const,
      error: `unknown outcome: ${String(body.outcome)}`,
    }
  }
)
