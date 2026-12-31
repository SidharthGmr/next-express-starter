export interface SmmTickResult {
  sweptPosts: number;
  reclaimedJobs: number;
  claimed: number;
  completed: number;
  failed: number;
}

import { ListResponseDto, SmmJobDto, SmmJobFilterParams } from '@pms/types';

export interface ISmmWorkerService {
  /** One maintenance + drain pass. Called by the cron route and the dev interval. */
  tick(maxJobs?: number): Promise<SmmTickResult>;
  listJobs(filters?: SmmJobFilterParams): Promise<ListResponseDto<SmmJobDto>>;
}
