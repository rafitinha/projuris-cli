import { describe, expect, it, vi } from "vitest";
import { ProjurisPermissionRepository } from "../src/repositories/ProjurisPermissionRepository.js";

function item(id: number, total = 51) {
  return {
    total: String(total),
    "id-tipo-req-requisitantes": String(4000 + id),
    "id-tipo-requisicao": String(500 + id),
    "id-pertence-usuario": "2249",
    "id-pertence-usuario-nome": "Origem",
    "pertence-a": "U",
  };
}

describe("paginação", () => {
  it("usa start 0 e 50 até alcançar total", async () => {
    const call = vi
      .fn()
      .mockResolvedValueOnce({
        LazyListaResponse: {
          "tipo-req-requisitantes-response": Array.from(
            { length: 50 },
            (_, i) => item(i)
          ),
        },
      })
      .mockResolvedValueOnce({
        LazyListaResponse: { "tipo-req-requisitantes-response": item(50) },
      });
    const repository = new ProjurisPermissionRepository(
      { call } as any,
      "https://host/services",
      50
    );
    const result = await repository.listAllByUser("REQUESTER", {
      id: "2249",
      name: "Origem",
    });
    expect(result).toHaveLength(51);
    expect(call.mock.calls[0][1]).toContain("<start>0</start>");
    expect(call.mock.calls[1][1]).toContain("<start>50</start>");
    expect(call.mock.calls[0][1]).toContain("<filtro>");
    expect(call.mock.calls[0][1]).not.toContain("<filter>");
  });
});
