import { ListResponseDto, ProductResponseDto, ProductFilterParams } from '@pms/types';
export interface IProductRepository {
  findAll(filters?: ProductFilterParams, page?: number, limit?: number, sortBy?: string, sortOrder?: 'asc' | 'desc'): Promise<ListResponseDto<ProductResponseDto>>;
  findById(id: number): Promise<ProductResponseDto | null>;
  delete(id: number, userId: string): Promise<ProductResponseDto>;
}
