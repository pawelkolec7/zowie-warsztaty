import { defineFunctionSchema, z } from "@zowieteam/functions"

export default defineFunctionSchema({
  inputs: {
    applicationId: z.string().meta({ title: "ID wniosku" }),
    received: z
      .boolean()
      .describe("Czy rodzic potwierdza, że regulacje dotarły")
      .meta({ title: "Rodzic otrzymał regulacje" }),
  },
  results: [
    { status: "delivered", title: "Regulacje uznane za doręczone", outputs: {} },
    { status: "failed_retry", title: "Nieudana, można wysłać ponownie", outputs: {} },
    { status: "failed_final", title: "Nieudana, koniec prób", outputs: {} },
    { status: "backend_error", title: "Błąd backendu", outputs: { error: z.string() } },
  ],
})
