import { Status } from '../enum/status.enum';
import { PageFilterParams } from './page.params';

export interface ProductFilterParams extends PageFilterParams {
  categoryId?: number | string | null;
  brandNameId?: number | string | null;
  createdById?: string;
  status?: Status | string | null;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  sortDirection?: 'asc' | 'desc' | 'ASC' | 'DESC';
}
