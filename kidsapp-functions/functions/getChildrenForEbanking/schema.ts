import { defineFunctionSchema, z } from "@zowieteam/functions"

const child = z.object({
  childId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  age: z.number(),
  accountIds: z.array(z.string()),
  hasAccount: z.boolean(),
})

export default defineFunctionSchema({
  inputs: {
    customerId: z
      .string()
      .describe("CIF rodzica (klienta dorosłego), np. C001")
      .meta({ title: "CIF rodzica" }),
  },
  results: [
    {
      status: "eligible_found",
      title: "Są dzieci 7-12 lat",
      description:
        "Rodzic ma co najmniej jedno dziecko w wieku 7-12 lat (także bez rachunku).",
      outputs: {
        count: z.number().describe("Liczba kwalifikujących się dzieci"),
        children: z
          .array(child)
          .describe("Dzieci 7-12 lat powiązane z rodzicem"),
        names: z.string().describe("Imiona dzieci oddzielone przecinkami"),
      },
    },
    {
      status: "no_children",
      title: "Brak dzieci pod CIF rodzica",
      description: "Rodzic nie ma powiązanych dzieci.",
      outputs: {},
    },
    {
      status: "no_children_in_age_range",
      title: "Brak dzieci w wieku 7-12",
      description: "Rodzic ma dzieci, ale żadne nie ma od 7 do 12 lat.",
      outputs: { childrenCount: z.number() },
    },
    {
      status: "not_a_guardian",
      title: "Klient nie jest rodzicem dorosłym",
      description: "Podany CIF jest nieznany albo należy do dziecka.",
      outputs: { reason: z.string() },
    },
    {
      status: "backend_error",
      title: "Błąd backendu",
      outputs: { error: z.string() },
    },
  ],
})
