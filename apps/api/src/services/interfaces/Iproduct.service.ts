import { ListResponseDto, ProductModel, ProductResponseDto, ProductFilterParams } from '@pms/types';
export interface IProductService {
  getAll(filters?: ProductFilterParams): Promise<ListResponseDto<ProductResponseDto>>;
  getById(id: number): Promise<ProductResponseDto | null>;
  delete(id: number, userId: string): Promise<ProductResponseDto>;
  create(data: ProductModel, userId: string): Promise<ProductResponseDto>;
  update(id: number, data: ProductModel, userId: string): Promise<ProductResponseDto>;
}
