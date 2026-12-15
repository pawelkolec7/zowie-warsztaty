import { defineFunction } from "@zowieteam/functions"
import schema from "./schema.ts"

const DEFAULT_BASE_URL = "https://moodiness-synthesis-quiver.ngrok-free.dev"
const MAX_CHECKS = 20

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null

type Poll = { kind: "sent" | "failed" | "unknown" | "error"; attempt: number; isFinal: boolean; error: string }

export default defineFunction(
  "waitForRegulations",
  "Sprawdza doręczenie regulacji na e-mail rodzica: do 20 sprawdzeń statusu wysyłki, kończy na sent, failed albo unknown",
  schema,
  ({ inputs, http, versionValue }) => {
    const baseUrl = versionValue.get("backendUrl") ?? DEFAULT_BASE_URL
    const url = `${baseUrl}/ebanking-applications/${encodeURIComponent(inputs.applicationId)}/regulations`

    // Platforma nie ma timerów w funkcjach, więc 20 sprawdzeń robimy jedno po drugim
    // (bez 1-sekundowej przerwy); licznik prób prowadzi backend.
    const poll = (n: number): Poll => {
      const response = http.get(url, { headers: { "ngrok-skip-browser-warning": "1" } })
      if (response.outcome === "failure" && response.status === null) {
        return { kind: "error", attempt: 0, isFinal: false, error: response.error }
      }
      if (response.outcome !== "success" || response.status !== 200 || !isRecord(response.body)) {
        return { kind: "error", attempt: 0, isFinal: false, error: `HTTP ${response.status}` }
      }
      const body = response.body
      const attempt = typeof body.attempt === "number" ? body.attempt : 1
      if (body.status === "sent") return { kind: "sent", attempt, isFinal: false, error: "" }
      if (body.status === "failed") {
        return { kind: "failed", attempt, isFinal: body.application_status === "regulations_failed_final", error: "" }
      }
      if (n >= MAX_CHECKS) return { kind: "unknown", attempt, isFinal: false, error: "" }
      return poll(n + 1)
    }

    const result = poll(1)
    if (result.kind === "sent") return { status: "sent" as const, attempt: result.attempt }
    if (result.kind === "failed") {
      return { status: "failed" as const, attempt: result.attempt, isFinal: result.isFinal }
    }
    if (result.kind === "unknown") return { status: "unknown" as const, attempt: result.attempt }
    return { status: "backend_error" as const, error: result.error }
  }
)
