import { defineFunctionSchema, z } from "@zowieteam/functions"

export default defineFunctionSchema({
  inputs: {
    applicationId: z.string().meta({ title: "ID wniosku" }),
  },
  results: [
    {
      status: "completed",
      title: "E-bankowość otwarta",
      outputs: {
        childLogin: z.string().describe("Numer login dziecka (8 cyfr)"),
        contractEmail: z.string().describe("Adres rodzica, na który wysłano umowę i login"),
      },
    },
    { status: "regulations_not_delivered", title: "Brak doręczonych regulacji", outputs: {} },
    { status: "already_completed", title: "Wniosek już zrealizowany", outputs: {} },
    { status: "backend_error", title: "Błąd backendu", outputs: { error: z.string() } },
  ],
})
