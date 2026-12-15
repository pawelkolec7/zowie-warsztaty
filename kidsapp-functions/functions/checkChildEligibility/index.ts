import { defineFunction } from "@zowieteam/functions"
import schema from "./schema.ts"

const DEFAULT_BASE_URL = "https://moodiness-synthesis-quiver.ngrok-free.dev"

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null

export default defineFunction(
  "checkChildEligibility",
  "Weryfikuje dziecko przed uruchomieniem e-bankowości: przedstawiciel ustawowy, wiek 7-12, rachunek, dowód, ankieta i brak aktywnej e-bankowości",
  schema,
  ({ inputs, http, versionValue }) => {
    const baseUrl = versionValue.get("backendUrl") ?? DEFAULT_BASE_URL
    const response = http.get(
      `${baseUrl}/children/${encodeURIComponent(inputs.childId)}/ebanking-eligibility?guardian_id=${encodeURIComponent(inputs.guardianId)}`,
      { headers: { "ngrok-skip-browser-warning": "1" } }
    )

    if (response.outcome === "failure" && response.status === null) {
      return { status: "backend_error" as const, error: response.error }
    }
    if (response.outcome !== "success" || !isRecord(response.body) || response.status !== 200) {
      return { status: "backend_error" as const, error: `HTTP ${response.status}` }
    }

    const body = response.body
    const checks = isRecord(body.checks) ? body.checks : {}
    const age = isRecord(checks.age) && typeof checks.age.age === "number" ? checks.age.age : 0
    const account = isRecord(checks.account) ? checks.account : {}
    const accountIds = Array.isArray(account.account_ids) ? account.account_ids.map(String) : []

    if (body.outcome === "ok") {
      return { status: "ok" as const, accountIds, accountCount: accountIds.length }
    }
    if (body.outcome === "not_legal_guardian") return { status: "not_legal_guardian" as const }
    if (body.outcome === "age_out_of_range") return { status: "age_out_of_range" as const, age }
    if (body.outcome === "account_not_open") return { status: "account_not_open" as const }
    if (body.outcome === "no_id_document") return { status: "no_id_document" as const }
    if (body.outcome === "id_document_outdated") return { status: "id_document_outdated" as const }
    if (body.outcome === "survey_required") return { status: "survey_required" as const }
    if (body.outcome === "ube_already_active") {
      const others = (Array.isArray(body.other_eligible_children) ? body.other_eligible_children : []).filter(isRecord)
      return {
        status: "ube_already_active" as const,
        otherChildrenCount: others.length,
        otherChildrenNames: others.map((c) => String(c.first_name)).join(", "),
        otherChildrenIds: others.map((c) => String(c.id)),
      }
    }
    return { status: "backend_error" as const, error: `unknown outcome: ${String(body.outcome)}` }
  }
)
