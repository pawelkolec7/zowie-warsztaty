import { defineFunctionTests } from "@zowieteam/functions"
import { testFunction } from "@zowieteam/functions/testing"
import runRedirectProcess from "./index.ts"

const B = "https://moodiness-synthesis-quiver.ngrok-free.dev"
const run = (action: "id_update_parent" | "survey_parent" | "open_child_account" | "id_update_child" | "survey_child", key: string, mock: { status?: number; body?: unknown }) =>
  testFunction(runRedirectProcess, { action, guardianId: "C001", childId: "CH003" }, { http: { [key]: mock } })

export default defineFunctionTests(({ test }) => {
  test("otwarcie rachunku zwraca id konta", async () => {
    const r = await run("open_child_account", `POST ${B}/children/CH003/accounts`, { status: 201, body: { id: "J003" } })
    if (r.status !== "done" || r.accountId !== "J003") throw new Error(JSON.stringify(r))
  })
  test("ankieta rodzica", async () => {
    const r = await run("survey_parent", `POST ${B}/customers/C001/survey`, { body: { result: "positive" } })
    if (r.status !== "done") throw new Error(r.status)
  })
  test("wynik negatywny", async () => {
    const r = await run("id_update_parent", `POST ${B}/customers/C001/id-update`, { status: 422, body: { detail: { code: "ID_UPDATE_FAILED" } } })
    if (r.status !== "negative_result" || r.reason !== "ID_UPDATE_FAILED") throw new Error(JSON.stringify(r))
  })
  test("dziecko bez dowodu", async () => {
    const r = await run("id_update_child", `POST ${B}/children/CH003/id-update`, { status: 409, body: { detail: { code: "CHILD_HAS_NO_ID_DOCUMENT" } } })
    if (r.status !== "child_has_no_id") throw new Error(r.status)
  })
  test("błąd backendu", async () => {
    const r = await run("survey_child", `POST ${B}/children/CH003/survey`, { status: 500 })
    if (r.status !== "backend_error") throw new Error(r.status)
  })
})
