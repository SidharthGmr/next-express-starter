import { Role, Status } from '@prisma/client';
import prisma from '../config/prisma';

import { IDashboardRepository } from './interfaces/idashboard.repository';
import { DashboardSummaryDto } from '@pms/types';

const RECENT_LIMIT = 5;

export class DashboardRepository implements IDashboardRepository {
  async getSummary(): Promise<DashboardSummaryDto> {
    const customerWhere = { role: Role.USER, NOT: { status: Status.Trash } };
    const customerSelect = { id: true, userId: true, name: true, email: true, phone: true, isActive: true, createdAt: true } as const;

    const [
      productTotal,
      productRecent,
      entryTotal,
      entryRecent,
      categoryTotal,
      categoryRecent,
      brandTotal,
      brandRecent,
      customerTotal,
      customerRecent,
      productsByCategory,
    ] = await Promise.all([
      prisma.product.count(),
      prisma.product.findMany({ orderBy: { createdAt: 'desc' }, take: RECENT_LIMIT }),
      prisma.masterEntry.count(),
      prisma.masterEntry.findMany({ orderBy: { createdAt: 'desc' }, take: RECENT_LIMIT }),
      prisma.category.count(),
      prisma.category.findMany({ orderBy: { createdAt: 'desc' }, take: RECENT_LIMIT }),
      prisma.brandName.count(),
      prisma.brandName.findMany({ orderBy: { createdAt: 'desc' }, take: RECENT_LIMIT }),
      prisma.users.count({ where: customerWhere }),
      prisma.users.findMany({ where: customerWhere, orderBy: { createdAt: 'desc' }, take: RECENT_LIMIT, select: customerSelect }),
      // Share of the catalog held by each category, for the distribution chart.
      prisma.product.groupBy({
        by: ['categoryId'],
        _count: { _all: true },
        where: { deletedAt: null },
        orderBy: { _count: { categoryId: 'desc' } },
        take: 6,
      }),
    ]);

    const categoryIds = productsByCategory.map((row) => row.categoryId);
    const categories = await prisma.category.findMany({
      where: { id: { in: categoryIds } },
      select: { id: true, name: true },
    });

    const distributionTotal = productsByCategory.reduce((sum, row) => sum + row._count._all, 0);
    const productDistribution = productsByCategory.map((row) => {
      const category = categories.find((cat) => cat.id === row.categoryId);
      const count = row._count._all;
      return {
        name: category?.name || 'Uncategorised',
        count,
        percentage: distributionTotal > 0 ? Math.round((count / distributionTotal) * 100) : 0,
      };
    });

    return {
      products: productRecent,
      entries: entryRecent,
      categories: categoryRecent,
      brands: brandRecent,
      customers: customerRecent,
      productTotal,
      entryTotal,
      categoryTotal,
      brandTotal,
      customerTotal,
      productDistribution,
    };
  }
}
