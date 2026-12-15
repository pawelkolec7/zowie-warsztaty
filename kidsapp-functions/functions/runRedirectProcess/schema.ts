import { defineFunctionSchema, z } from "@zowieteam/functions"

export default defineFunctionSchema({
  inputs: {
    action: z
      .enum(["id_update_parent", "survey_parent", "open_child_account", "id_update_child", "survey_child"])
      .describe("Który podproces przekierowania wykonać")
      .meta({ title: "Podproces" }),
    guardianId: z.string().describe("CIF rodzica").meta({ title: "CIF rodzica" }),
    childId: z
      .string()
      .describe("CIF dziecka; dla podprocesów rodzica może być pusty")
      .meta({ title: "CIF dziecka" }),
  },
  results: [
    {
      status: "done",
      title: "Podproces zakończony pozytywnie",
      outputs: { accountId: z.string().describe("ID nowego rachunku (tylko open_child_account), inaczej pusty") },
    },
    { status: "negative_result", title: "Wynik negatywny", outputs: { reason: z.string() } },
    { status: "child_has_no_id", title: "Dziecko nie ma dowodu", outputs: {} },
    { status: "backend_error", title: "Błąd backendu", outputs: { error: z.string() } },
  ],
})
