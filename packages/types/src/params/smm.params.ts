import { ContentStatus, ContentType, SmmJobStatus, SmmPostStatus } from '../enum/smm.enum';
import { PageFilterParams } from './page.params';

export interface SmmPostFilterParams extends PageFilterParams {
  status?: SmmPostStatus;
  /** Narrow to posts targeting this SocialPage id. */
  pageId?: string;
  /** Posts whose scheduled/published time falls in this window (calendar view). */
  scheduledFrom?: Date | string;
  scheduledTo?: Date | string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ContentFilterParams extends PageFilterParams {
  status?: ContentStatus;
  type?: ContentType;
}

export interface SmmJobFilterParams extends PageFilterParams {
  status?: SmmJobStatus;
  type?: string;
}
