import { defineFunctionSchema, z } from "@zowieteam/functions"

export default defineFunctionSchema({
  inputs: {
    guardianId: z.string().meta({ title: "CIF rodzica" }),
    childId: z.string().meta({ title: "CIF dziecka" }),
    childPhone: z.string().describe("Telefon dziecka, 9 cyfr; spacje i myślniki są usuwane").meta({ title: "Telefon dziecka" }),
    childEmail: z.string().meta({ title: "E-mail dziecka" }),
    guardianEmail: z.string().meta({ title: "E-mail rodzica" }),
    accountId: z.string().describe("ID rachunku dziecka, np. J002").meta({ title: "Rachunek dziecka" }),
    dailyTransferLimit: z.string().describe("Limit przelewów w Erste Mobile, 50-100 zł").meta({ title: "Limit przelewów" }),
  },
  results: [
    {
      status: "submitted",
      title: "Wniosek złożony, regulacje wysłane",
      outputs: { applicationId: z.string(), normalizedPhone: z.string() },
    },
    {
      status: "invalid_data",
      title: "Niepoprawne dane",
      outputs: {
        field: z.enum(["childPhone", "childEmail", "guardianEmail", "dailyTransferLimit"]),
        message: z.string(),
      },
    },
    {
      status: "rejected",
      title: "Wniosek odrzucony przez bank",
      outputs: { code: z.string(), message: z.string() },
    },
    { status: "backend_error", title: "Błąd backendu", outputs: { error: z.string() } },
  ],
})
