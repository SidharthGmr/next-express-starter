import { BrandNameDto, BrandNameFilterParams, CreateBrandNameModel, ListResponseDto } from '@pms/types';

export interface IBrandNameService {
  create(data: CreateBrandNameModel): Promise<BrandNameDto>;
  getAll(filters?: BrandNameFilterParams): Promise<ListResponseDto<BrandNameDto>>;
  getById(id: number): Promise<BrandNameDto>;
  update(id: number, data: CreateBrandNameModel): Promise<BrandNameDto>;
  delete(id: number): Promise<BrandNameDto>;
}
