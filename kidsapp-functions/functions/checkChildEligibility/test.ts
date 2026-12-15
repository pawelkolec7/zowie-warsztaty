import { defineFunctionTests } from "@zowieteam/functions"
import { testFunction } from "@zowieteam/functions/testing"
import checkChildEligibility from "./index.ts"

const URL = "GET https://moodiness-synthesis-quiver.ngrok-free.dev/children/CH002/ebanking-eligibility*"
const run = (body: unknown, status = 200) =>
  testFunction(checkChildEligibility, { childId: "CH002", guardianId: "C001" }, { http: { [URL]: { status, body } } })

export default defineFunctionTests(({ test }) => {
  test("ok zwraca rachunki", async () => {
    const r = await run({ outcome: "ok", checks: { age: { age: 10 }, account: { account_ids: ["J002"] } } })
    if (r.status !== "ok") throw new Error(`got ${r.status}`)
    if (r.accountCount !== 1 || r.accountIds[0] !== "J002") throw new Error("accounts")
  })
  test("wiek poza przedziałem", async () => {
    const r = await run({ outcome: "age_out_of_range", checks: { age: { age: 13 } } })
    if (r.status !== "age_out_of_range" || r.age !== 13) throw new Error(`got ${JSON.stringify(r)}`)
  })
  test("pozostałe statusy", async () => {
    const names = ["not_legal_guardian", "account_not_open", "no_id_document", "id_document_outdated", "survey_required"]
    await Promise.all(names.map(async (n) => {
      const r = await run({ outcome: n })
      if (r.status !== n) throw new Error(`${n} -> ${r.status}`)
    }))
  })
  test("ube już aktywne z innymi dziećmi", async () => {
    const r = await run({ outcome: "ube_already_active", other_eligible_children: [{ id: "CH003", first_name: "Lena", age: 7 }] })
    if (r.status !== "ube_already_active") throw new Error(`got ${r.status}`)
    if (r.otherChildrenCount !== 1 || r.otherChildrenNames !== "Lena") throw new Error("others")
  })
  test("błąd backendu", async () => {
    const r = await run(null, 500)
    if (r.status !== "backend_error") throw new Error(`got ${r.status}`)
  })
})
