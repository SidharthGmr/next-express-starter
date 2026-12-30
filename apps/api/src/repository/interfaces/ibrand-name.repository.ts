import { BrandNameDto, BrandNameFilterParams, ListResponseDto } from "@pms/types";

export interface IBrandNameRepository {
    findAll(filters?: BrandNameFilterParams, page?: number, limit?: number, sortBy?: string, sortOrder?: 'asc' | 'desc'): Promise<ListResponseDto<BrandNameDto>>;
    findById(id: number): Promise<BrandNameDto | null>;
    delete(id: number): Promise<BrandNameDto>;
}
