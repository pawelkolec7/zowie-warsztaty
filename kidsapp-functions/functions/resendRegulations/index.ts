import { defineFunction } from "@zowieteam/functions"
import schema from "./schema.ts"

const DEFAULT_BASE_URL = "https://moodiness-synthesis-quiver.ngrok-free.dev"
const EMAIL = /^[^@\s]+@[^@\s.]+(\.[^@\s.]+)*\.[A-Za-z]{2,}$/

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null

export default defineFunction(
  "resendRegulations",
  "Wysyła regulacje ponownie po nieudanej wysyłce, opcjonalnie na poprawiony adres e-mail rodzica",
  schema,
  ({ inputs, http, versionValue }) => {
    const email = inputs.guardianEmail.trim()
    if (email !== "" && !EMAIL.test(email)) return { status: "invalid_email" as const }

    const baseUrl = versionValue.get("backendUrl") ?? DEFAULT_BASE_URL
    const response = http.post(
      `${baseUrl}/ebanking-applications/${encodeURIComponent(inputs.applicationId)}/regulations/resend`,
      {
        headers: { "ngrok-skip-browser-warning": "1" },
        data: email === "" ? {} : { guardian_email: email },
      }
    )

    if (response.outcome === "failure" && response.status === null) {
      return { status: "backend_error" as const, error: response.error }
    }
    if (response.status === 409) return { status: "max_attempts_reached" as const }
    if (response.status !== 200 || !isRecord(response.body)) {
      return { status: "backend_error" as const, error: `HTTP ${response.status}` }
    }
    return {
      status: "resent" as const,
      email: typeof response.body.email === "string" ? response.body.email : email,
      emailChanged: response.body.email_changed === true,
    }
  }
)
