import { PermissionKind } from "../domain/models.js";

export interface PermissionDefinition {
  kind: PermissionKind;
  endpointPath: string;
  context: string;
  entityTag: string;
  responseTag: string;
  relationIdTag: string;
  includeBelongsToFilter: boolean;
  targetExclusionOperator: string;
}

export const PERMISSION_DEFINITIONS: Record<
  PermissionKind,
  PermissionDefinition
> = {
  REQUESTER: {
    kind: "REQUESTER",
    endpointPath: "TipoReqRequisitantesWS",
    context: "TRRQ",
    entityTag: "tipo-req-requisitantes",
    responseTag: "tipo-req-requisitantes-response",
    relationIdTag: "id-tipo-req-requisitantes",
    includeBelongsToFilter: false,
    targetExclusionOperator: "!%",
  },
  EXECUTOR: {
    kind: "EXECUTOR",
    endpointPath: "TipoReqExecutoresWS",
    context: "TREX",
    entityTag: "tipo-req-executores",
    responseTag: "tipo-req-executores-response",
    relationIdTag: "id-tipo-req-executores",
    includeBelongsToFilter: true,
    targetExclusionOperator: "<>",
  },
  APPROVER: {
    kind: "APPROVER",
    endpointPath: "TipoReqAprovadoresWS",
    context: "TRAP",
    entityTag: "tipo-req-aprovadores",
    responseTag: "tipo-req-aprovadores-response",
    relationIdTag: "id-tipo-req-aprovadores",
    includeBelongsToFilter: true,
    targetExclusionOperator: "<>",
  },
  CANCELLER: {
    kind: "CANCELLER",
    endpointPath: "TipoReqCanceladoresWS",
    context: "TRCA",
    entityTag: "tipo-req-canceladores",
    responseTag: "tipo-req-canceladores-response",
    relationIdTag: "id-tipo-req-canceladores",
    includeBelongsToFilter: true,
    targetExclusionOperator: "<>",
  },
  MANAGER: {
    kind: "MANAGER",
    endpointPath: "TipoReqGestoresWS",
    context: "TRGE",
    entityTag: "tipo-req-gestores",
    responseTag: "tipo-req-gestores-response",
    relationIdTag: "id-tipo-req-gestores",
    includeBelongsToFilter: true,
    targetExclusionOperator: "<>",
  },
};
