import { defineFunctionSchema, z } from "@zowieteam/functions"

export default defineFunctionSchema({
  inputs: {
    customerId: z
      .string()
      .describe("CIF rodzica (klienta dorosłego), np. C001")
      .meta({ title: "CIF rodzica" }),
  },
  results: [
    {
      status: "ok",
      title: "Rodzic może kontynuować",
      description: "Dowód ważny, PESEL niezastrzeżony, ankieta aktualna.",
      outputs: {},
    },
    {
      status: "id_update_required",
      title: "Nieważny dowód: ID Update",
      outputs: { message: z.string() },
    },
    {
      status: "pesel_restricted",
      title: "PESEL zastrzeżony",
      description: "Proces kończy się komunikatem o zastrzeżonym PESEL.",
      outputs: { message: z.string().describe("Gotowy komunikat dla rodzica") },
    },
    {
      status: "survey_required",
      title: "Ankieta rodzica nieaktualna",
      outputs: { message: z.string() },
    },
    {
      status: "not_a_guardian",
      title: "Klient nie jest rodzicem dorosłym",
      description: "CIF jest nieznany albo należy do dziecka.",
      outputs: { reason: z.string() },
    },
    {
      status: "backend_error",
      title: "Błąd backendu",
      outputs: { error: z.string() },
    },
  ],
})
