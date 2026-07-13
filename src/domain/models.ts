export type PermissionKind =
  | 'REQUESTER'
  | 'EXECUTOR'
  | 'APPROVER'
  | 'CANCELLER'
  | 'MANAGER';

export interface UserRef {
  id: string;
  name: string;
}

export interface PermissionRecord {
  kind: PermissionKind;
  relationId: string;
  requestTypeId: string;
  userId: string;
  userName?: string;
  belongsTo: 'U';
  createdAt?: string;
}

export interface RequestType {
  id: string;
  title: string;
  context?: string;
}

export interface PermissionMatrixRow {
  requestTypeId: string;
  requestTypeName: string;
  requester: boolean;
  executor: boolean;
  approver: boolean;
  canceller: boolean;
  manager: boolean;
}

export interface CloneInsertion {
  kind: PermissionKind;
  requestTypeId: string;
}

export interface ClonePlan {
  source: UserRef;
  target: UserRef;
  rows: PermissionMatrixRow[];
  insertions: CloneInsertion[];
}

export interface InsertResult {
  kind: PermissionKind;
  relationId: string;
  requestTypeId: string;
  targetUserId: string;
  targetUserName?: string;
  createdAt?: string;
}

export interface CloneExecutionResult {
  inserted: InsertResult[];
  skipped: CloneInsertion[];
  errors: Array<CloneInsertion & { message: string }>;
}
