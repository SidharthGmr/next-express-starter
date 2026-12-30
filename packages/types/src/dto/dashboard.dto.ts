import { Status } from '../enum/status.enum';

/** Raw rows as the dashboard query returns them - recent lists, not full response DTOs. */
export interface DashboardProductDto {
  id: number;
  name: string;
  slug: string;
  parentId?: number | null;
  categoryId: number;
  brandNameId?: number | null;
  description?: string | null;
  images: string[];
  status: Status;
  displayOrder?: number | null;
  createdAt: Date | string;
  updatedAt?: Date | string | null;
  createdById: string;
  updatedById?: string | null;
}

export interface DashboardEntryDto {
  id: number;
  name: string;
  slug: string;
  status: Status;
  displayOrder?: number | null;
  createdAt: Date | string;
  updatedAt?: Date | string | null;
}

export interface DashboardCategoryDto {
  id: number;
  name: string;
  description?: string | null;
  parentId?: number | null;
  status: Status;
  displayOrder?: number | null;
  createdAt: Date | string;
  updatedAt?: Date | string | null;
}

export interface DashboardBrandDto {
  id: number;
  name: string;
  status: Status;
  displayOrder?: number | null;
  createdAt: Date | string;
  updatedAt?: Date | string | null;
}

export interface DashboardCustomerDto {
  id: number;
  userId: string;
  name: string;
  email: string;
  phone?: string | null;
  isActive: boolean;
  createdAt: Date | string;
}

/** Share of the catalog held by one category, for the distribution chart. */
export interface DistributionDto {
  name: string;
  count: number;
  percentage: number;
}

export interface DashboardSectionDto<T> {
  total: number;
  recent: T[];
}

export interface DashboardSummaryDto {
  products: DashboardProductDto[];
  entries: DashboardEntryDto[];
  categories: DashboardCategoryDto[];
  brands: DashboardBrandDto[];
  customers: DashboardCustomerDto[];
  productTotal: number;
  entryTotal: number;
  categoryTotal: number;
  brandTotal: number;
  customerTotal: number;
  productDistribution: DistributionDto[];
}
