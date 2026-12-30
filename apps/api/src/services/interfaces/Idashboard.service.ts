import { DashboardSummaryDto } from '@pms/types';

export interface IDashboardService {
  getSummary(): Promise<DashboardSummaryDto>;
}
