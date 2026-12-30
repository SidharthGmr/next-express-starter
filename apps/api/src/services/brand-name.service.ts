import { BrandNameDto, BrandNameFilterParams, CreateBrandNameModel, ListResponseDto } from '@pms/types';
import { inject, injectable } from 'inversify';
import { TYPES } from '../config/ioc.types';
import ConflictError from '../exceptions/conflict-error';
import NotFoundError from '../exceptions/not-found-error';
import type IUnitOfWork from '../repository/interfaces/iunitofwork.repository';
import { brandNameSelect } from '../repository/brand-name.repository';
import { IBrandNameService } from './interfaces/Ibrand-name.service';

@injectable()
export class BrandNameService implements IBrandNameService {
  constructor(@inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork) { }

  async create(data: CreateBrandNameModel): Promise<BrandNameDto> {
    return this.unitOfWork.transaction(async (transactionClient) => {
      const brandNameData = await transactionClient.brandName.create({
        data: {
          name: data.name,
          ...(data.status !== undefined && { status: data.status }),
          ...(data.images !== undefined && { images: data.images }),
          ...(data.displayOrder !== undefined && { displayOrder: data.displayOrder }),
        },
        select: brandNameSelect,
      });
      return brandNameData;
    });
  }

  async getAll(filters?: BrandNameFilterParams): Promise<ListResponseDto<BrandNameDto>> {
    return this.unitOfWork.BrandName.findAll(filters, filters?.page, filters?.recordPerPage, filters?.sortBy ?? undefined, filters?.sortOrder);
  }

  async getById(id: number): Promise<BrandNameDto> {
    return this.findExisting(id);
  }

  async update(id: number, data: CreateBrandNameModel): Promise<BrandNameDto> {
    await this.findExisting(id);

    return this.unitOfWork.transaction(async (transactionClient) => {
      const brandNameData = await transactionClient.brandName.update({
        where: { id },
        data: {
          ...(data.name !== undefined && { name: data.name }),
          ...(data.status !== undefined && { status: data.status }),
          ...(data.images !== undefined && { images: data.images }),
          ...(data.displayOrder !== undefined && { displayOrder: data.displayOrder }),
          updatedAt: new Date(),
        },
        select: brandNameSelect,
      });
      return brandNameData;
    });
  }

  async delete(id: number): Promise<BrandNameDto> {
    await this.findExisting(id);

    return this.unitOfWork.BrandName.delete(id);
  }

  private async findExisting(id: number): Promise<BrandNameDto> {
    const existing = await this.unitOfWork.BrandName.findById(id);
    if (!existing) throw new NotFoundError('Brand name not found');
    return existing;
  }
}
