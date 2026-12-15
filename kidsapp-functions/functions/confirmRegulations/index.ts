import { defineFunction } from "@zowieteam/functions"
import schema from "./schema.ts"

const DEFAULT_BASE_URL = "https://moodiness-synthesis-quiver.ngrok-free.dev"

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null

export default defineFunction(
  "confirmRegulations",
  "Zapisuje potwierdzenie rodzica, czy regulacje dotarły (stan unknown po 20 sprawdzeniach)",
  schema,
  ({ inputs, http, versionValue }) => {
    const baseUrl = versionValue.get("backendUrl") ?? DEFAULT_BASE_URL
    const response = http.post(
      `${baseUrl}/ebanking-applications/${encodeURIComponent(inputs.applicationId)}/regulations/confirm`,
      { headers: { "ngrok-skip-browser-warning": "1" }, data: { received: inputs.received } }
    )

    if (response.outcome === "failure" && response.status === null) {
      return { status: "backend_error" as const, error: response.error }
    }
    if (response.status !== 200 || !isRecord(response.body)) {
      return { status: "backend_error" as const, error: `HTTP ${response.status}` }
    }
    if (response.body.status === "regulations_delivered") return { status: "delivered" as const }
    if (response.body.status === "regulations_failed") return { status: "failed_retry" as const }
    if (response.body.status === "regulations_failed_final") return { status: "failed_final" as const }
    return { status: "backend_error" as const, error: `unexpected status: ${String(response.body.status)}` }
  }
)
