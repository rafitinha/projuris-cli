import {
  CloneExecutionResult,
  ClonePlan,
  PermissionKind,
  PermissionMatrixRow,
  UserRef,
} from "../domain/models.js";
import { PermissionRepository } from "../repositories/PermissionRepository.js";
import { RequestTypeRepository } from "../repositories/RequestTypeRepository.js";

const KINDS: PermissionKind[] = [
  "REQUESTER",
  "EXECUTOR",
  "APPROVER",
  "CANCELLER",
  "MANAGER",
];
const FIELD_BY_KIND = {
  REQUESTER: "requester",
  EXECUTOR: "executor",
  APPROVER: "approver",
  CANCELLER: "canceller",
  MANAGER: "manager",
} as const;

export class PermissionCloneService {
  constructor(
    private readonly permissionRepository: PermissionRepository,
    private readonly requestTypeRepository: RequestTypeRepository
  ) {}

  async createPlan(source: UserRef, target: UserRef): Promise<ClonePlan> {
    if (!source.id || !target.id)
      throw new Error("Origem e destino precisam ter ID.");
    if (source.id === target.id)
      throw new Error("Origem e destino não podem ser o mesmo usuário.");

    const collections = await Promise.all(
      KINDS.map(kind =>
        this.permissionRepository.listAllByUser(kind, source, target)
      )
    );
    const rowsByType = new Map<string, PermissionMatrixRow>();
    for (const records of collections) {
      for (const record of records) {
        if (!record.requestTypeId) continue;
        const row = rowsByType.get(record.requestTypeId) ?? {
          requestTypeId: record.requestTypeId,
          requestTypeName: `Tipo ${record.requestTypeId}`,
          requester: false,
          executor: false,
          approver: false,
          canceller: false,
          manager: false,
        };
        row[FIELD_BY_KIND[record.kind]] = true;
        rowsByType.set(record.requestTypeId, row);
      }
    }

    await Promise.all(
      [...rowsByType.values()].map(async row => {
        const type = await this.requestTypeRepository.getById(
          row.requestTypeId
        );
        if (type) row.requestTypeName = type.title;
      })
    );

    const rows = [...rowsByType.values()].sort((a, b) =>
      a.requestTypeName.localeCompare(b.requestTypeName, "pt-BR")
    );
    const insertions = rows.flatMap(row =>
      KINDS.filter(kind => row[FIELD_BY_KIND[kind]]).map(kind => ({
        kind,
        requestTypeId: row.requestTypeId,
      }))
    );
    return { source, target, rows, insertions };
  }

  async execute(plan: ClonePlan): Promise<CloneExecutionResult> {
    const inserted: CloneExecutionResult["inserted"] = [];
    const skipped: CloneExecutionResult["skipped"] = [];
    const errors: CloneExecutionResult["errors"] = [];

    // Sequencial para não sobrecarregar os endpoints e produzir relatório por item.
    for (const item of plan.insertions) {
      try {
        inserted.push(
          await this.permissionRepository.insert(
            item.kind,
            plan.target.id,
            item.requestTypeId
          )
        );
      } catch (error) {
        errors.push({
          ...item,
          message: error instanceof Error ? error.message : String(error),
        });
      }
    }
    return { inserted, skipped, errors };
  }
}
