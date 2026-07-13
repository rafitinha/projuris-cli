import {
  InsertResult,
  PermissionKind,
  PermissionRecord,
  UserRef,
} from "../domain/models.js";

export interface PermissionRepository {
  listAllByUser(
    kind: PermissionKind,
    source: UserRef,
    target?: UserRef
  ): Promise<PermissionRecord[]>;
  insert(
    kind: PermissionKind,
    targetUserId: string,
    requestTypeId: string
  ): Promise<InsertResult>;
}
