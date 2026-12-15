import { defineFunction } from "@zowieteam/functions"
import schema from "./schema.ts"

const DEFAULT_BASE_URL = "https://moodiness-synthesis-quiver.ngrok-free.dev"

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null

const errorCode = (body: unknown): string => {
  const detail = isRecord(body) ? body.detail : null
  return isRecord(detail) && typeof detail.code === "string" ? detail.code : ""
}

export default defineFunction(
  "runRedirectProcess",
  "Symuluje podprocesy, do których przekierowujemy rodzica: ID Update i ankieta rodzica, otwarcie rachunku dziecka, aktualizacja dowodu i ankieta dziecka",
  schema,
  ({ inputs, http, versionValue }) => {
    const baseUrl = versionValue.get("backendUrl") ?? DEFAULT_BASE_URL
    const parent = encodeURIComponent(inputs.guardianId)
    const child = encodeURIComponent(inputs.childId)
    const paths = {
      id_update_parent: { path: `/customers/${parent}/id-update`, data: { result: "positive" } },
      survey_parent: { path: `/customers/${parent}/survey`, data: { result: "positive" } },
      open_child_account: { path: `/children/${child}/accounts`, data: { guardian_id: inputs.guardianId } },
      id_update_child: { path: `/children/${child}/id-update`, data: { result: "positive" } },
      survey_child: { path: `/children/${child}/survey`, data: { result: "positive" } },
    }
    const target = paths[inputs.action]
    const response = http.post(`${baseUrl}${target.path}`, {
      headers: { "ngrok-skip-browser-warning": "1" },
      data: target.data,
    })

    if (response.outcome === "failure" && response.status === null) {
      return { status: "backend_error" as const, error: response.error }
    }
    if (response.status === 409 && errorCode(response.body) === "CHILD_HAS_NO_ID_DOCUMENT") {
      return { status: "child_has_no_id" as const }
    }
    if (response.status === 409 && errorCode(response.body) === "ACCOUNT_ALREADY_OPEN") {
      return { status: "done" as const, accountId: "" }
    }
    if (response.status === 422) {
      return { status: "negative_result" as const, reason: errorCode(response.body) || "422" }
    }
    if (response.outcome !== "success" || (response.status !== 200 && response.status !== 201)) {
      return { status: "backend_error" as const, error: `HTTP ${response.status}` }
    }
    const accountId =
      inputs.action === "open_child_account" && isRecord(response.body) && typeof response.body.id === "string"
        ? response.body.id
        : ""
    return { status: "done" as const, accountId }
  }
)
