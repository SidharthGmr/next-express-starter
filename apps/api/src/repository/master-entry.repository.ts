import { Prisma, Status } from "@prisma/client";
import prisma from "../config/prisma";
import { ListResponseDto, MasterEntryDto, MasterEntryFilterParams, JsonValue } from '@pms/types';
import { IMasterEntryRepository } from "./interfaces/imaster-entry.repository";

const entryInclude = {
    category: { select: { id: true, name: true } },
};

type EntryWithRelations = Prisma.MasterEntryGetPayload<{ include: typeof entryInclude }>;

// Sorting is client-driven, so only real columns are honoured - anything else falls
// back to the default instead of failing the query.
const SORTABLE_COLUMNS = new Set(['name', 'slug', 'status', 'displayOrder', 'createdAt', 'updatedAt']);

function toDto(row: EntryWithRelations): MasterEntryDto {
    return {
        id: row.id,
        name: row.name,
        slug: row.slug,
        categoryId: row.categoryId,
        status: row.status,
        displayOrder: row.displayOrder,
        metadata: (row.metadata ?? null) as JsonValue | null,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        category: row.category,
    };
}

export class MasterEntryRepository implements IMasterEntryRepository {
    async findAll(filters?: MasterEntryFilterParams): Promise<ListResponseDto<MasterEntryDto>> {
        let page = 1;
        let limit = 10;
        const where: Prisma.MasterEntryWhereInput = { NOT: { status: Status.Trash } };

        if (filters) {
            page = filters.page ?? page;
            limit = filters.recordPerPage ?? limit;

            if (filters.search) {
                where.OR = [
                    { name: { contains: filters.search, mode: 'insensitive' } },
                    { slug: { contains: filters.search, mode: 'insensitive' } },
                ];
            }

            if (filters.status != null) {
                where.status = filters.status;
                delete where.NOT;
            }

            if (filters.slug !== undefined) where.slug = filters.slug;

            // An unscoped entry (null) applies everywhere, so it stays in the result
            // next to the ones scoped to the requested id. This goes under AND because the
            // OR slot is already taken by `search`.
            if (filters.categoryId !== undefined) {
                where.AND = [{ OR: [{ categoryId: filters.categoryId }, { categoryId: null }] }];
            }

            if (filters.startDate != null || filters.endDate != null) {
                where.createdAt = {
                    ...(filters.startDate != null && { gte: filters.startDate }),
                    ...(filters.endDate != null && { lte: filters.endDate }),
                };
            }
        }

        // Newest-first by default so a freshly added entry is visible on page 1.
        // Callers that want dropdown order pass sortBy=displayOrder explicitly, and get
        // nulls last so unordered rows do not lead.
        const column = filters?.sortBy && SORTABLE_COLUMNS.has(filters.sortBy) ? filters.sortBy : 'createdAt';
        const direction: Prisma.SortOrder = filters?.sortOrder === 'asc' ? 'asc' : 'desc';
        const orderBy: Prisma.MasterEntryOrderByWithRelationInput[] =
            column === 'displayOrder'
                ? [{ displayOrder: { sort: direction, nulls: 'last' } }, { id: 'desc' }]
                : [{ [column]: direction }, { id: 'desc' }];

        const showAll = filters?.showAllRecords === true;
        const skip = showAll ? undefined : (page - 1) * limit;
        const take = showAll ? undefined : limit;

        const [data, total] = await Promise.all([
            prisma.masterEntry.findMany({
                where,
                include: entryInclude,
                orderBy,
                ...(skip !== undefined && { skip }),
                ...(take !== undefined && { take }),
            }),
            prisma.masterEntry.count({ where }),
        ]);

        return { totalRecord: total, data: data.map(toDto) };
    }

    // `tx` matters when the caller is inside a transaction: a read on the global client
    // cannot see rows the open transaction has not committed yet.
    async findById(id: number, tx: Prisma.TransactionClient = prisma): Promise<MasterEntryDto | null> {
        const row = await tx.masterEntry.findUnique({ where: { id }, include: entryInclude });
        return row ? toDto(row) : null;
    }

    async findBySlug(slug: string): Promise<MasterEntryDto | null> {
        const row = await prisma.masterEntry.findUnique({
            where: { slug },
            include: entryInclude,
        });
        return row ? toDto(row) : null;
    }

    async delete(id: number): Promise<MasterEntryDto> {
        const row = await prisma.masterEntry.update({
            where: { id },
            data: { status: Status.Trash },
            include: entryInclude,
        });
        return toDto(row);
    }
}
