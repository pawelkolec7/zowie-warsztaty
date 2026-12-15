import { defineFunctionTests } from "@zowieteam/functions"
import { testFunction } from "@zowieteam/functions/testing"
import checkParentEligibility from "./index.ts"

const URL = (id: string) =>
  `GET https://moodiness-synthesis-quiver.ngrok-free.dev/customers/${id}/ebanking-eligibility`

const run = (id: string, mock: { status?: number; body?: unknown }) =>
  testFunction(checkParentEligibility, { customerId: id }, { http: { [URL(id)]: mock } })

export default defineFunctionTests(({ test }) => {
  test("ok", async () => {
    const r = await run("C001", { body: { outcome: "ok" } })
    if (r.status !== "ok") throw new Error(`got ${r.status}`)
  })
  test("id_update_required", async () => {
    const r = await run("C004", { body: { outcome: "id_update_required", message: "x" } })
    if (r.status !== "id_update_required") throw new Error(`got ${r.status}`)
  })
  test("pesel_restricted z komunikatem", async () => {
    const r = await run("C004", { body: { outcome: "pesel_restricted", message: "Masz zastrzeżony PESEL" } })
    if (r.status !== "pesel_restricted") throw new Error(`got ${r.status}`)
    if (r.message !== "Masz zastrzeżony PESEL") throw new Error(r.message)
  })
  test("survey_required", async () => {
    const r = await run("C004", { body: { outcome: "survey_required" } })
    if (r.status !== "survey_required") throw new Error(`got ${r.status}`)
  })
  test("CIF dziecka", async () => {
    const r = await run("CH001", { status: 403, body: { detail: { code: "CUSTOMER_IS_CHILD" } } })
    if (r.status !== "not_a_guardian") throw new Error(`got ${r.status}`)
  })
  test("błąd backendu", async () => {
    const r = await run("C001", { status: 500 })
    if (r.status !== "backend_error") throw new Error(`got ${r.status}`)
  })
})
