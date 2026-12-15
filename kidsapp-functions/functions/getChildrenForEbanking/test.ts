import { defineFunctionTests } from "@zowieteam/functions"
import { testFunction } from "@zowieteam/functions/testing"
import getChildrenForEbanking from "./index.ts"

const URL = "GET https://moodiness-synthesis-quiver.ngrok-free.dev/customers"

const child = (id: string, name: string, age: number) => ({
  id,
  first_name: name,
  last_name: "Kowalska",
  age,
  account_ids: [`J${id}`],
})

export default defineFunctionTests(({ test }) => {
  test("zwraca tylko dzieci 7-12 lat", async () => {
    const r = await testFunction(
      getChildrenForEbanking,
      { customerId: "C001" },
      {
        http: {
          [`${URL}/C001/children`]: {
            body: {
              count: 3,
              children: [
                child("CH001", "Zuzanna", 13),
                child("CH002", "Michał", 10),
                child("CH003", "Lena", 7),
              ],
            },
          },
        },
      }
    )
    if (r.status !== "eligible_found") throw new Error(`got ${r.status}`)
    if (r.count !== 2) throw new Error(`expected 2, got ${r.count}`)
    if (r.names !== "Michał, Lena") throw new Error(`names: ${r.names}`)
  })

  test("brak dzieci", async () => {
    const r = await testFunction(
      getChildrenForEbanking,
      { customerId: "C004" },
      { http: { [`${URL}/C004/children`]: { body: { count: 0, children: [] } } } }
    )
    if (r.status !== "no_children") throw new Error(`got ${r.status}`)
  })

  test("dzieci poza przedziałem wieku", async () => {
    const r = await testFunction(
      getChildrenForEbanking,
      { customerId: "C002" },
      {
        http: {
          [`${URL}/C002/children`]: {
            body: { children: [child("CH004", "Kacper", 17), child("CH009", "Maja", 6)] },
          },
        },
      }
    )
    if (r.status !== "no_children_in_age_range") throw new Error(`got ${r.status}`)
    if (r.childrenCount !== 2) throw new Error("expected childrenCount 2")
  })

  test("CIF dziecka lub nieznany", async () => {
    const r = await testFunction(
      getChildrenForEbanking,
      { customerId: "CH001" },
      {
        http: {
          [`${URL}/CH001/children`]: {
            status: 403,
            body: { detail: { code: "CUSTOMER_IS_CHILD" } },
          },
        },
      }
    )
    if (r.status !== "not_a_guardian") throw new Error(`got ${r.status}`)
    if (r.reason !== "CUSTOMER_IS_CHILD") throw new Error(`reason: ${r.reason}`)
  })

  test("błąd backendu", async () => {
    const r = await testFunction(
      getChildrenForEbanking,
      { customerId: "C001" },
      { http: { [`${URL}/C001/children`]: { status: 500 } } }
    )
    if (r.status !== "backend_error") throw new Error(`got ${r.status}`)
  })
})
