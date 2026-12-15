import { defineFunctionTests } from "@zowieteam/functions"
import { testFunction } from "@zowieteam/functions/testing"
import confirmRegulations from "./index.ts"

const KEY = "POST https://moodiness-synthesis-quiver.ngrok-free.dev/ebanking-applications/APP1/regulations/confirm"
const run = (received: boolean, appStatus: string) =>
  testFunction(confirmRegulations, { applicationId: "APP1", received }, { http: { [KEY]: { body: { status: appStatus } } } })

export default defineFunctionTests(({ test }) => {
  test("potwierdzone", async () => {
    const r = await run(true, "regulations_delivered")
    if (r.status !== "delivered") throw new Error(r.status)
  })
  test("niepotwierdzone, pierwsza próba", async () => {
    const r = await run(false, "regulations_failed")
    if (r.status !== "failed_retry") throw new Error(r.status)
  })
  test("niepotwierdzone, druga próba", async () => {
    const r = await run(false, "regulations_failed_final")
    if (r.status !== "failed_final") throw new Error(r.status)
  })
})
