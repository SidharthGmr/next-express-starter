import { Status } from "../enum/status.enum";
import { JsonValue } from "./json.dto";

/** Just enough of the linked row to label it in a listing without a second request. */
export interface MasterEntryRelationDto {
  id: number;
  name: string;
}

export interface MasterEntryDto {
  id: number;
  name: string;
  slug: string;
  categoryId?: number | null;
  status: Status;
  displayOrder?: number | null;
  metadata?: JsonValue | null;
  createdAt: Date | string;
  updatedAt?: Date | string | null;
  category?: MasterEntryRelationDto | null;
}

export interface CreateMasterEntryDto {
  name: string;
  slug: string;
  categoryId?: number | null;
  status?: Status;
  displayOrder?: number | null;
  metadata?: JsonValue | null;
}
