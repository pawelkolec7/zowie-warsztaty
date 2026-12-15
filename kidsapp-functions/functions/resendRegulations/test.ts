import { defineFunctionTests } from "@zowieteam/functions"
import { testFunction } from "@zowieteam/functions/testing"
import resendRegulations from "./index.ts"

const KEY = "POST https://moodiness-synthesis-quiver.ngrok-free.dev/ebanking-applications/APP1/regulations/resend"
const run = (guardianEmail: string, mock: { status?: number; body?: unknown } = { body: { email: "a@b.pl", email_changed: true } }) =>
  testFunction(resendRegulations, { applicationId: "APP1", guardianEmail }, { http: { [KEY]: mock } })

export default defineFunctionTests(({ test }) => {
  test("wysyła na poprawiony adres", async () => {
    const r = await run("a@b.pl")
    if (r.status !== "resent" || !r.emailChanged) throw new Error(JSON.stringify(r))
  })
  test("pusty adres: ten sam", async () => {
    const r = await run("", { body: { email: "x@y.pl", email_changed: false } })
    if (r.status !== "resent" || r.emailChanged) throw new Error(JSON.stringify(r))
  })
  test("niepoprawny e-mail", async () => {
    const r = await run("zly-adres")
    if (r.status !== "invalid_email") throw new Error(r.status)
  })
  test("koniec prób", async () => {
    const r = await run("", { status: 409, body: { detail: { code: "MAX_ATTEMPTS_REACHED" } } })
    if (r.status !== "max_attempts_reached") throw new Error(r.status)
  })
})
