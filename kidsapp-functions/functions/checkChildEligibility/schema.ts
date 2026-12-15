import { defineFunctionSchema, z } from "@zowieteam/functions"

export default defineFunctionSchema({
  inputs: {
    childId: z.string().describe("CIF dziecka, np. CH002").meta({ title: "CIF dziecka" }),
    guardianId: z.string().describe("CIF rodzica składającego wniosek").meta({ title: "CIF rodzica" }),
  },
  results: [
    {
      status: "ok",
      title: "Można składać wniosek",
      outputs: {
        accountIds: z.array(z.string()).describe("ID rachunków dziecka"),
        accountCount: z.number(),
      },
    },
    { status: "not_legal_guardian", title: "Nie jest przedstawicielem ustawowym", outputs: {} },
    { status: "age_out_of_range", title: "Wiek poza 7-12", outputs: { age: z.number() } },
    { status: "account_not_open", title: "Brak rachunku: otwarcie rachunku", outputs: {} },
    { status: "no_id_document", title: "Dziecko bez dowodu", outputs: {} },
    { status: "id_document_outdated", title: "Dowód dziecka nieaktualny", outputs: {} },
    { status: "survey_required", title: "Ankieta dziecka nieaktualna", outputs: {} },
    {
      status: "ube_already_active",
      title: "E-bankowość już aktywna",
      outputs: {
        otherChildrenCount: z.number().describe("Inne dzieci 7-12 lat bez usług"),
        otherChildrenNames: z.string().describe("Imiona innych dzieci, po przecinku"),
        otherChildrenIds: z.array(z.string()),
      },
    },
    { status: "backend_error", title: "Błąd backendu", outputs: { error: z.string() } },
  ],
})
