import { Status } from '../enum/status.enum';

export interface CreateMasterEntryModel {
  name: string;
  slug: string;
  /** Leave empty to let the entry apply to every category. */
  categoryId?: number | null;
  status: Status;
  displayOrder?: number | null;
}

export type UpdateMasterEntryModel = Partial<CreateMasterEntryModel>;
