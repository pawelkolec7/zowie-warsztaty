import { defineFunctionSchema, z } from "@zowieteam/functions"

export default defineFunctionSchema({
  inputs: {
    applicationId: z.string().meta({ title: "ID wniosku" }),
    guardianEmail: z
      .string()
      .describe("Poprawiony e-mail rodzica; pusty = ten sam adres")
      .meta({ title: "E-mail rodzica" }),
  },
  results: [
    {
      status: "resent",
      title: "Wysłano ponownie",
      outputs: { email: z.string(), emailChanged: z.boolean() },
    },
    { status: "invalid_email", title: "Niepoprawny e-mail", outputs: {} },
    {
      status: "max_attempts_reached",
      title: "Koniec prób: rodzic ma wrócić później",
      outputs: {},
    },
    { status: "backend_error", title: "Błąd backendu", outputs: { error: z.string() } },
  ],
})
