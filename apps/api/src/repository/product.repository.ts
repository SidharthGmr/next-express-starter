import { Prisma, Status } from '@prisma/client';
import prisma from '../config/prisma';
import { ListResponseDto, ProductResponseDto, ProductFilterParams } from '@pms/types';
import { IProductRepository } from './interfaces/iproduct.repository';

const SORTABLE_COLUMNS = new Set(['name', 'createdAt', 'updatedAt', 'displayOrder', 'id']);

const productSelect = {
  id: true,
  name: true,
  parentId: true,
  slug: true,
  description: true,
  images: true,
  status: true,
  displayOrder: true,
  createdById: true,
  updatedById: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, name: true } },
  brandName: { select: { id: true, name: true } },
} satisfies Prisma.productSelect;

export class ProductRepository implements IProductRepository {

  async findAll(
    filters?: ProductFilterParams,
    page = 1,
    limit = 10,
    sortBy = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<ListResponseDto<ProductResponseDto>> {
    const column = SORTABLE_COLUMNS.has(sortBy) ? sortBy : 'createdAt';
    const direction: Prisma.SortOrder = sortOrder === 'asc' ? 'asc' : 'desc';
    const where: Prisma.productWhereInput = {};

    if (filters) {
      page = filters.page ?? page;
      limit = filters.recordPerPage ?? limit;

      if (filters.search) {
        where.OR = [
          { name: { contains: filters.search, mode: 'insensitive' } },
          { slug: { contains: filters.search, mode: 'insensitive' } },
        ];
      }

      if (filters.categoryId != null) where.categoryId = Number(filters.categoryId);
      if (filters.brandNameId != null) where.brandNameId = Number(filters.brandNameId);
      if (filters.createdById !== undefined) where.createdById = filters.createdById;

      if (filters.startDate != null || filters.endDate != null) {
        where.createdAt = {
          ...(filters.startDate != null && { gte: new Date(filters.startDate) }),
          ...(filters.endDate != null && { lte: new Date(filters.endDate) }),
        };
      }
    }

    const showAll = filters?.showAllRecords === true;

    if (filters?.status != null) {
      where.status = filters.status as Status;
    } else if (!showAll) {
      where.NOT = { status: Status.Trash };
    }

    const skip = showAll ? undefined : (page - 1) * limit;
    const take = showAll ? undefined : limit;

    const [data, total] = await Promise.all([prisma.product.findMany({
      where, orderBy: [{ [column]: direction }, { id: 'desc' }],
      ...(skip !== undefined && { skip }),
      ...(take !== undefined && { take }),
      select: productSelect,
    }),
    prisma.product.count({ where }),
    ]);

    return { totalRecord: total, data };
  }

  async findById(id: number): Promise<ProductResponseDto | null> {
    const product = await prisma.product.findUnique({ where: { id }, select: productSelect });
    if (!product) return null;
    return product;
  }

  async delete(id: number, userId: string): Promise<ProductResponseDto> {
    return prisma.product.update({
      where: { id },
      data: {
        status: Status.Trash,
        deletedById: userId,
        deletedAt: new Date()
      }
    });
  }
}
