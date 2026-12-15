import { defineFunctionTests } from "@zowieteam/functions"
import { testFunction } from "@zowieteam/functions/testing"
import waitForRegulations from "./index.ts"

const KEY = "GET https://moodiness-synthesis-quiver.ngrok-free.dev/ebanking-applications/APP1/regulations"
const run = (body: unknown, status = 200) =>
  testFunction(waitForRegulations, { applicationId: "APP1" }, { http: { [KEY]: { status, body } } })

export default defineFunctionTests(({ test }) => {
  test("sent", async () => {
    const r = await run({ status: "sent", attempt: 1 })
    if (r.status !== "sent") throw new Error(r.status)
  })
  test("failed pierwsza wysyłka", async () => {
    const r = await run({ status: "failed", attempt: 1, application_status: "regulations_failed" })
    if (r.status !== "failed" || r.isFinal) throw new Error(JSON.stringify(r))
  })
  test("failed ostateczny", async () => {
    const r = await run({ status: "failed", attempt: 2, application_status: "regulations_failed_final" })
    if (r.status !== "failed" || !r.isFinal) throw new Error(JSON.stringify(r))
  })
  test("in_progress przez 20 sprawdzeń to unknown", async () => {
    const r = await run({ status: "in_progress", attempt: 1 })
    if (r.status !== "unknown") throw new Error(r.status)
  })
  test("błąd backendu", async () => {
    const r = await run(null, 404)
    if (r.status !== "backend_error") throw new Error(r.status)
  })
})
