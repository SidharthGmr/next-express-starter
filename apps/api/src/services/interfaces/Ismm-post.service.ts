import {
  CreateSmmPostModel,
  ListResponseDto,
  RetrySmmPostModel,
  ScheduleSmmPostModel,
  SmmDashboardDto,
  SmmPostDto,
  SmmPostFilterParams,
  UpdateSmmPostModel,
} from '@pms/types';

export interface ISmmPostService {
  getAll(filters?: SmmPostFilterParams): Promise<ListResponseDto<SmmPostDto>>;
  getById(id: string): Promise<SmmPostDto>;
  create(model: CreateSmmPostModel, userId: string): Promise<SmmPostDto>;
  update(id: string, model: UpdateSmmPostModel, userId: string): Promise<SmmPostDto>;
  /** DRAFT or CANCELLED only - anything published is history and stays. */
  delete(id: string): Promise<void>;

  publishNow(id: string, userId: string): Promise<SmmPostDto>;
  schedule(id: string, model: ScheduleSmmPostModel, userId: string): Promise<SmmPostDto>;
  cancel(id: string, userId: string): Promise<SmmPostDto>;
  /** Re-attempt failed targets (optionally a subset). */
  retry(id: string, model: RetrySmmPostModel | undefined, userId: string): Promise<SmmPostDto>;

  dashboard(): Promise<SmmDashboardDto>;
}
