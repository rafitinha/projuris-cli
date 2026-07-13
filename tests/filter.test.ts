import { describe, expect, it } from "vitest";
import { ProjurisFilterBuilder } from "../src/soap/ProjurisFilterBuilder.js";

describe("ProjurisFilterBuilder", () => {
  it("escapa operador <> para XML", () => {
    const value = ProjurisFilterBuilder.build([
      {
        context: "TREX",
        field: "ID_PERTENCE_USUARIO",
        operator: "<>",
        displayValue: "Destino",
        value: "2477",
      },
    ]);
    expect(value).toContain("o:&quot;&lt;&gt;&quot;");
  });
});
