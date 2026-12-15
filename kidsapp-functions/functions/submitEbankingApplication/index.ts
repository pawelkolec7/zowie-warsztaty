import { defineFunction } from "@zowieteam/functions"
import schema from "./schema.ts"

const DEFAULT_BASE_URL = "https://moodiness-synthesis-quiver.ngrok-free.dev"

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null

// Budowa nazwa@domena.końcówka: jeden @, niepusty człon przed @, domena z kropką
// i końcówką min. 2 litery, bez spacji.
const EMAIL = /^[^@\s]+@[^@\s.]+(\.[^@\s.]+)*\.[A-Za-z]{2,}$/

export default defineFunction(
  "submitEbankingApplication",
  "Składa wniosek o e-bankowość dla dziecka (waliduje dane, zapisuje wniosek i wysyła regulacje na e-mail rodzica)",
  schema,
  ({ inputs, http, versionValue }) => {
    const phone = inputs.childPhone.replace(/[\s-]/g, "")
    if (!/^[4-8]\d{8}$/.test(phone)) {
      return {
        status: "invalid_data" as const,
        field: "childPhone" as const,
        message: "Numer telefonu ma mieć dokładnie 9 cyfr i być numerem komórkowym (zaczynać się od 4, 5, 6, 7 lub 8).",
      }
    }
    if (!EMAIL.test(inputs.childEmail.trim())) {
      return {
        status: "invalid_data" as const,
        field: "childEmail" as const,
        message: "Adres e-mail dziecka ma mieć postać nazwa@domena.pl.",
      }
    }
    if (!EMAIL.test(inputs.guardianEmail.trim())) {
      return {
        status: "invalid_data" as const,
        field: "guardianEmail" as const,
        message: "Adres e-mail rodzica ma mieć postać nazwa@domena.pl.",
      }
    }
    const limit = Number.parseInt(inputs.dailyTransferLimit, 10)
    if (!(limit >= 50 && limit <= 100)) {
      return {
        status: "invalid_data" as const,
        field: "dailyTransferLimit" as const,
        message: "Limit przelewów w Erste Mobile mieści się w przedziale 50-100 zł.",
      }
    }

    const baseUrl = versionValue.get("backendUrl") ?? DEFAULT_BASE_URL
    const response = http.post(`${baseUrl}/ebanking-applications`, {
      headers: { "ngrok-skip-browser-warning": "1" },
      data: {
        guardian_id: inputs.guardianId,
        child_id: inputs.childId,
        child_phone: phone,
        child_email: inputs.childEmail.trim(),
        guardian_email: inputs.guardianEmail.trim(),
        account_id: inputs.accountId,
        daily_transfer_limit: limit,
      },
    })

    if (response.outcome === "failure" && response.status === null) {
      return { status: "backend_error" as const, error: response.error }
    }
    if (response.status === 201 && isRecord(response.body) && typeof response.body.id === "string") {
      return { status: "submitted" as const, applicationId: response.body.id, normalizedPhone: phone }
    }
    if (response.status === 403 || response.status === 409 || response.status === 422) {
      const detail = isRecord(response.body) && isRecord(response.body.detail) ? response.body.detail : {}
      return {
        status: "rejected" as const,
        code: typeof detail.code === "string" ? detail.code : `HTTP ${response.status}`,
        message: typeof detail.message === "string" ? detail.message : "",
      }
    }
    return { status: "backend_error" as const, error: `HTTP ${response.status}` }
  }
)
