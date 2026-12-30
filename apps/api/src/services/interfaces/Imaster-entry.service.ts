import { ListResponseDto, CreateMasterEntryDto, MasterEntryDto, MasterEntryFilterParams } from '@pms/types';
export interface IMasterEntryService {
    getAll(filters?: MasterEntryFilterParams): Promise<ListResponseDto<MasterEntryDto>>;
    getById(id: number): Promise<MasterEntryDto | null>;
    getBySlug(slug: string): Promise<MasterEntryDto | null>;
    create(data: CreateMasterEntryDto): Promise<MasterEntryDto>;
    update(id: number, data: CreateMasterEntryDto): Promise<MasterEntryDto>;
    delete(id: number): Promise<MasterEntryDto>;
}
