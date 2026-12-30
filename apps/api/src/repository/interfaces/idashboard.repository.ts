import { DashboardSummaryDto } from '@pms/types';

export interface IDashboardRepository {
  getSummary(): Promise<DashboardSummaryDto>;
}
