import { defineFunction } from "@zowieteam/functions"
import schema from "./schema.ts"

const DEFAULT_BASE_URL = "https://moodiness-synthesis-quiver.ngrok-free.dev"

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null

export default defineFunction(
  "completeApplication",
  "Otwiera e-bankowość dla dziecka po doręczeniu regulacji: wysyła rodzicowi umowę z loginem i SMS z hasłem na telefon dziecka",
  schema,
  ({ inputs, http, versionValue }) => {
    const baseUrl = versionValue.get("backendUrl") ?? DEFAULT_BASE_URL
    const response = http.post(
      `${baseUrl}/ebanking-applications/${encodeURIComponent(inputs.applicationId)}/complete`,
      { headers: { "ngrok-skip-browser-warning": "1" }, data: {} }
    )

    if (response.outcome === "failure" && response.status === null) {
      return { status: "backend_error" as const, error: response.error }
    }
    const detail = isRecord(response.body) && isRecord(response.body.detail) ? response.body.detail : {}
    if (response.status === 409 && detail.code === "REGULATIONS_NOT_DELIVERED") {
      return { status: "regulations_not_delivered" as const }
    }
    if (response.status === 409 && detail.code === "ALREADY_COMPLETED") {
      return { status: "already_completed" as const }
    }
    if (response.status !== 200 || !isRecord(response.body)) {
      return { status: "backend_error" as const, error: `HTTP ${response.status}` }
    }
    const contract = isRecord(response.body.contract_email) ? response.body.contract_email : {}
    return {
      status: "completed" as const,
      childLogin: String(response.body.child_login),
      contractEmail: typeof contract.to === "string" ? contract.to : "",
    }
  }
)
