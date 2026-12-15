import { defineFunctionSchema, z } from "@zowieteam/functions"

export default defineFunctionSchema({
  inputs: {
    applicationId: z.string().describe("ID wniosku o e-bankowość dziecka").meta({ title: "ID wniosku" }),
  },
  results: [
    {
      status: "sent",
      title: "Regulacje doręczone",
      outputs: { attempt: z.number() },
    },
    {
      status: "failed",
      title: "Wysyłka nieudana",
      description: "Status failed w trakcie sprawdzania. isFinal=true po drugiej nieudanej wysyłce.",
      outputs: { attempt: z.number(), isFinal: z.boolean() },
    },
    {
      status: "unknown",
      title: "Nie wiadomo (20 sprawdzeń in progress)",
      description: "Trzeba poprosić rodzica o potwierdzenie, że regulacje dotarły.",
      outputs: { attempt: z.number() },
    },
    { status: "backend_error", title: "Błąd backendu", outputs: { error: z.string() } },
  ],
})
