import { defineFunctionTests } from "@zowieteam/functions"
import { testFunction } from "@zowieteam/functions/testing"
import submitEbankingApplication from "./index.ts"

const KEY = "POST https://moodiness-synthesis-quiver.ngrok-free.dev/ebanking-applications"
const base = {
  guardianId: "C001",
  childId: "CH002",
  childPhone: "600 123-456",
  childEmail: "michal@poczta.pl",
  guardianEmail: "anna@poczta.pl",
  accountId: "J002",
  dailyTransferLimit: "70",
}
const run = (over: Partial<typeof base>, mock: { status?: number; body?: unknown } = { status: 201, body: { id: "APP1" } }) =>
  testFunction(submitEbankingApplication, { ...base, ...over }, { http: { [KEY]: mock } })

export default defineFunctionTests(({ test }) => {
  test("składa wniosek i normalizuje telefon", async () => {
    const r = await run({})
    if (r.status !== "submitted") throw new Error(JSON.stringify(r))
    if (r.applicationId !== "APP1" || r.normalizedPhone !== "600123456") throw new Error(JSON.stringify(r))
  })
  test("telefon: za krótki, niekomórkowy, litery", async () => {
    await Promise.all(["60012345", "300123456", "60012345a", ""].map(async (p) => {
      const r = await run({ childPhone: p })
      if (r.status !== "invalid_data" || r.field !== "childPhone") throw new Error(`${p} -> ${JSON.stringify(r)}`)
    }))
  })
  test("e-mail: błędne postacie", async () => {
    await Promise.all(["jan@", "@poczta.pl", "jan@poczta", "jan@@poczta.pl", "ja n@poczta.pl", "jan@poczta.p"].map(async (e) => {
      const r = await run({ guardianEmail: e })
      if (r.status !== "invalid_data" || r.field !== "guardianEmail") throw new Error(`${e} -> ${JSON.stringify(r)}`)
    }))
  })
  test("limit poza 50-100", async () => {
    const r = await run({ dailyTransferLimit: "120" })
    if (r.status !== "invalid_data" || r.field !== "dailyTransferLimit") throw new Error(JSON.stringify(r))
  })
  test("odrzucony przez bank", async () => {
    const r = await run({}, { status: 422, body: { detail: { code: "PESEL_RESTRICTED", message: "m" } } })
    if (r.status !== "rejected" || r.code !== "PESEL_RESTRICTED") throw new Error(JSON.stringify(r))
  })
  test("błąd backendu", async () => {
    const r = await run({}, { status: 500 })
    if (r.status !== "backend_error") throw new Error(r.status)
  })
})
