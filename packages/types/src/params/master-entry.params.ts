import { Status } from '../enum/status.enum';
import { PageFilterParams } from './page.params';

export interface MasterEntryFilterParams extends PageFilterParams {
  status?: Status | null;
  slug?: string;
  /**
   * Narrows to the entries a category can use. Rows left unscoped (categoryId null)
   * apply everywhere, so they are returned alongside the matches rather than filtered out.
   */
  categoryId?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
