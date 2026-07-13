import { RequestType } from "../domain/models.js";

export interface RequestTypeRepository {
  getById(id: string): Promise<RequestType | null>;
}
