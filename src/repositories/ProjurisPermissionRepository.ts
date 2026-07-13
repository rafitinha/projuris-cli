import {
  InsertResult,
  PermissionKind,
  PermissionRecord,
  UserRef,
} from "../domain/models.js";
import { SoapBusinessError, SoapFaultError } from "../soap/errors.js";
import {
  ProjurisFilterBuilder,
  FilterCondition,
} from "../soap/ProjurisFilterBuilder.js";
import { ProjurisSoapClient } from "../soap/ProjurisSoapClient.js";
import { xmlTag } from "../soap/xml.js";
import { PERMISSION_DEFINITIONS } from "./permissionDefinitions.js";
import { PermissionRepository } from "./PermissionRepository.js";

export class ProjurisPermissionRepository implements PermissionRepository {
  constructor(
    private readonly client: ProjurisSoapClient,
    private readonly baseUrl: string,
    private readonly pageSize = 50
  ) {}

  async listAllByUser(
    kind: PermissionKind,
    source: UserRef,
    target?: UserRef
  ): Promise<PermissionRecord[]> {
    const definition = PERMISSION_DEFINITIONS[kind];
    const endpoint = `${this.baseUrl}/${definition.endpointPath}`;
    const records: PermissionRecord[] = [];
    let start = 0;
    let total = Number.POSITIVE_INFINITY;

    while (start < total) {
      const request = this.buildListRequest(kind, source, target, start);
      let body: Record<string, any>;
      try {
        body = await this.client.call(endpoint, request);
      } catch (error) {
        // Neste contrato, "Consulta não retornou registros" é o retorno normal para lista vazia.
        if (error instanceof SoapFaultError && error.isNoRecords)
          return records;
        throw error;
      }

      const container = body?.LazyListaResponse;
      if (!container)
        throw new SoapBusinessError(
          `Resposta de consulta ${kind} sem LazyListaResponse.`,
          body
        );
      const pageItems = this.asArray(container[definition.responseTag]);
      if (pageItems.length === 0) break;

      const pageRecords = pageItems.map((item: any) =>
        this.mapPermission(kind, item)
      );
      records.push(...pageRecords);
      total = this.integer(pageItems[0]?.total, records.length);

      // Conforme contrato informado, o cursor avança de 50 em 50.
      start += this.pageSize;
      // Proteções para servidor inconsistente e loop infinito.
      if (records.length >= total || pageItems.length < this.pageSize) break;
    }

    return this.unique(
      records,
      record => `${record.kind}:${record.relationId || record.requestTypeId}`
    );
  }

  async insert(
    kind: PermissionKind,
    targetUserId: string,
    requestTypeId: string
  ): Promise<InsertResult> {
    const definition = PERMISSION_DEFINITIONS[kind];
    const endpoint = `${this.baseUrl}/${definition.endpointPath}`;
    const entity =
      `<${definition.entityTag}>` +
      xmlTag("id-tipo-requisicao", requestTypeId) +
      xmlTag("id-pertence-usuario", targetUserId) +
      xmlTag("pertence-a", "U") +
      `</${definition.entityTag}>`;
    const body = await this.client.call(
      endpoint,
      `<web:IncluirRequest>${entity}</web:IncluirRequest>`
    );
    const response = body?.IncluirResponse?.[definition.responseTag];
    if (!response)
      throw new SoapBusinessError(
        `Inclusão ${kind} sem ${definition.responseTag}.`,
        body
      );

    const relationId = this.text(response[definition.relationIdTag]);
    const returnedRequestTypeId = this.text(response["id-tipo-requisicao"]);
    const returnedUserId = this.text(response["id-pertence-usuario"]);
    if (
      !relationId ||
      returnedRequestTypeId !== requestTypeId ||
      returnedUserId !== targetUserId
    ) {
      throw new SoapBusinessError(
        `Resposta de inclusão ${kind} inconsistente.`,
        response
      );
    }

    return {
      kind,
      relationId,
      requestTypeId: returnedRequestTypeId,
      targetUserId: returnedUserId,
      targetUserName:
        this.text(response["id-pertence-usuario-nome"]) || undefined,
      createdAt: this.text(response["data-cadastro"]) || undefined,
    };
  }

  private buildListRequest(
    kind: PermissionKind,
    source: UserRef,
    target: UserRef | undefined,
    start: number
  ): string {
    const d = PERMISSION_DEFINITIONS[kind];
    const conditions: FilterCondition[] = [];
    if (d.includeBelongsToFilter) {
      conditions.push({
        context: d.context,
        field: "PERTENCE_A",
        operator: "=",
        displayValue: "Usuário",
        value: "U",
      });
    }
    conditions.push({
      context: d.context,
      field: "ID_PERTENCE_USUARIO",
      operator: "=",
      displayValue: source.name,
      value: source.id,
    });
    if (target) {
      conditions.push({
        context: d.context,
        field: "ID_PERTENCE_USUARIO",
        operator: d.targetExclusionOperator,
        displayValue: target.name,
        value: target.id,
      });
    }
    const filtro = ProjurisFilterBuilder.build(conditions);
    // O contrato confirmado usa sempre <filtro>, nunca <filter>.
    return (
      `<web:LazyListaRequest><${d.entityTag}><filtro>${filtro}</filtro>` +
      `${xmlTag("start", start)}</${d.entityTag}></web:LazyListaRequest>`
    );
  }

  private mapPermission(
    kind: PermissionKind,
    item: Record<string, any>
  ): PermissionRecord {
    const d = PERMISSION_DEFINITIONS[kind];
    return {
      kind,
      relationId: this.text(item[d.relationIdTag]),
      requestTypeId: this.text(item["id-tipo-requisicao"]),
      userId: this.text(item["id-pertence-usuario"]),
      userName: this.text(item["id-pertence-usuario-nome"]) || undefined,
      belongsTo: "U",
      createdAt: this.text(item["data-cadastro"]) || undefined,
    };
  }

  private asArray<T>(value: T | T[] | undefined): T[] {
    return value == null ? [] : Array.isArray(value) ? value : [value];
  }

  private text(value: unknown): string {
    return value == null || typeof value === "object"
      ? ""
      : String(value).trim().replace(/^"|"$/g, "");
  }

  private integer(value: unknown, fallback: number): number {
    const parsed = Number(this.text(value));
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
  }

  private unique<T>(values: T[], key: (value: T) => string): T[] {
    const map = new Map<string, T>();
    for (const value of values) map.set(key(value), value);
    return [...map.values()];
  }
}
