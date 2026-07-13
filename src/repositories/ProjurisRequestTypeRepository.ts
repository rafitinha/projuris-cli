import { RequestType } from "../domain/models.js";
import { SoapBusinessError, SoapFaultError } from "../soap/errors.js";
import { ProjurisFilterBuilder } from "../soap/ProjurisFilterBuilder.js";
import { ProjurisSoapClient } from "../soap/ProjurisSoapClient.js";
import { xmlTag } from "../soap/xml.js";
import { RequestTypeRepository } from "./RequestTypeRepository.js";

export class ProjurisRequestTypeRepository implements RequestTypeRepository {
  private readonly endpoint: string;
  constructor(
    private readonly client: ProjurisSoapClient,
    baseUrl: string
  ) {
    this.endpoint = `${baseUrl}/LtTipoRequisicaoWS`;
  }

  async getById(id: string): Promise<RequestType | null> {
    const filtro = ProjurisFilterBuilder.build([
      {
        context: "TR",
        field: "ID_TIPO_REQUISICAO",
        operator: "=",
        displayValue: id,
        value: id,
      },
    ]);
    const request =
      `<web:ListaRequest><lt-tipo-requisicao><filtro>${filtro}</filtro>` +
      `${xmlTag("start", 0)}</lt-tipo-requisicao></web:ListaRequest>`;
    let body: Record<string, any>;
    try {
      body = await this.client.call(this.endpoint, request);
    } catch (error) {
      if (error instanceof SoapFaultError && error.isNoRecords) return null;
      throw error;
    }
    const response = body?.ListaResponse?.["lt-tipo-requisicao-response"];
    if (!response)
      throw new SoapBusinessError(
        "Resposta de tipo de requisição sem registro esperado.",
        body
      );
    const item = Array.isArray(response) ? response[0] : response;
    return {
      id: this.text(item["id-tipo-requisicao"]) || id,
      title:
        this.text(item.titulo) ||
        this.text(item["id-modelo-documento-titulo"]) ||
        `Tipo ${id}`,
      context: this.text(item["id-contexto"]) || undefined,
    };
  }

  private text(value: unknown): string {
    return value == null || typeof value === "object"
      ? ""
      : String(value).trim();
  }
}
