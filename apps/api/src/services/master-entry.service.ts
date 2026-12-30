import { Status } from "@prisma/client";
import { inject, injectable } from "inversify";
import { TYPES } from "../config/ioc.types";
import { ListResponseDto, CreateMasterEntryDto, MasterEntryDto, MasterEntryFilterParams } from '@pms/types';
import NotFoundError from "../exceptions/not-found-error";

import type IUnitOfWork from "../repository/interfaces/iunitofwork.repository";
import { IMasterEntryService } from "./interfaces/Imaster-entry.service";

@injectable()
export class MasterEntryService implements IMasterEntryService {
  constructor(@inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork) { }

  async getAll(filters?: MasterEntryFilterParams): Promise<ListResponseDto<MasterEntryDto>> {
    return this.unitOfWork.MasterEntry.findAll(filters);
  }

  async getById(id: number): Promise<MasterEntryDto | null> {
    const entry = await this.unitOfWork.MasterEntry.findById(id);
    if (!entry) throw new NotFoundError("Master entry not found");
    return entry;
  }

  async getBySlug(slug: string): Promise<MasterEntryDto | null> {
    const entry = await this.unitOfWork.MasterEntry.findBySlug(slug);
    if (!entry) throw new NotFoundError("Master entry not found");
    return entry;
  }

  async create(data: CreateMasterEntryDto): Promise<MasterEntryDto> {
    return this.unitOfWork.transaction(async (transactionClient) => {
      const created = await transactionClient.masterEntry.create({
        data: {
          name: data.name,
          slug: data.slug.toLowerCase(),
          categoryId: data.categoryId ?? null,
          status: data.status ?? Status.Published,
          displayOrder: data.displayOrder ?? null,
        },
        select: { id: true },
      });

      // Read back through the transaction client - the global one cannot see this row yet.
      const entry = await this.unitOfWork.MasterEntry.findById(created.id, transactionClient);
      if (!entry) throw new NotFoundError("Master entry not found");
      return entry;
    });
  }

  async update(id: number, data: CreateMasterEntryDto): Promise<MasterEntryDto> {
    const existing = await this.unitOfWork.MasterEntry.findById(id);
    if (!existing) throw new NotFoundError("Master entry not found");

    return this.unitOfWork.transaction(async (transactionClient) => {
      await transactionClient.masterEntry.update({
        where: { id },
        data: {
          ...(data.name !== undefined && { name: data.name }),
          ...(data.slug !== undefined && { slug: data.slug.toLowerCase() }),
          // `?? null` rather than `|| null` so clearing the scope stays distinct from 0.
          ...(data.categoryId !== undefined && { categoryId: data.categoryId ?? null }),
          ...(data.status !== undefined && { status: data.status }),
          ...(data.displayOrder !== undefined && { displayOrder: data.displayOrder ?? null }),
        },
      });

      const entry = await this.unitOfWork.MasterEntry.findById(id, transactionClient);
      if (!entry) throw new NotFoundError("Master entry not found");
      return entry;
    });
  }

  async delete(id: number): Promise<MasterEntryDto> {
    const existing = await this.unitOfWork.MasterEntry.findById(id);
    if (!existing) throw new NotFoundError("Master entry not found");
    if (existing.status === Status.Trash) return existing;

    return this.unitOfWork.MasterEntry.delete(id);
  }
}
