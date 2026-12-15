import { defineFunctionTests } from "@zowieteam/functions"
import { testFunction } from "@zowieteam/functions/testing"
import completeApplication from "./index.ts"

const KEY = "POST https://moodiness-synthesis-quiver.ngrok-free.dev/ebanking-applications/APP1/complete"
const run = (mock: { status?: number; body?: unknown }) =>
  testFunction(completeApplication, { applicationId: "APP1" }, { http: { [KEY]: mock } })

export default defineFunctionTests(({ test }) => {
  test("otwiera usługi i zwraca login", async () => {
    const r = await run({ body: { child_login: "77490176", contract_email: { to: "anna@poczta.pl" } } })
    if (r.status !== "completed" || r.childLogin !== "77490176" || r.contractEmail !== "anna@poczta.pl") throw new Error(JSON.stringify(r))
  })
  test("regulacje niedoręczone", async () => {
    const r = await run({ status: 409, body: { detail: { code: "REGULATIONS_NOT_DELIVERED" } } })
    if (r.status !== "regulations_not_delivered") throw new Error(r.status)
  })
  test("już zrealizowany", async () => {
    const r = await run({ status: 409, body: { detail: { code: "ALREADY_COMPLETED" } } })
    if (r.status !== "already_completed") throw new Error(r.status)
  })
  test("błąd backendu", async () => {
    const r = await run({ status: 500 })
    if (r.status !== "backend_error") throw new Error(r.status)
  })
})
