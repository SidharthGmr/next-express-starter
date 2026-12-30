import { Status } from '@prisma/client';
import { Request, Response } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import { CustomResponse, ListResponseDto, CreateMasterEntryDto, MasterEntryDto, MasterEntryFilterParams } from '@pms/types';
import IUnitOfService from '../services/interfaces/iunitof.service';

export class MasterEntryController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) { }

  // A non-numeric categoryId is dropped rather than passed on as NaN,
  // which Prisma rejects at query time.
  private toId = (raw: unknown): number | undefined => {
    if (raw === undefined || raw === null || raw === '') return undefined;
    const parsed = parseInt(raw as string);
    return isNaN(parsed) ? undefined : parsed;
  };

  getAll = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<MasterEntryDto>>>> => {
    const rawDirection = (req.query['sortDirection'] || req.query['sortOrder']) as string | undefined;

    const filters: MasterEntryFilterParams = Object.fromEntries(
      Object.entries({
        page: req.query['page'] ? parseInt(req.query['page'] as string) : undefined,
        recordPerPage: req.query['recordPerPage'] ? parseInt(req.query['recordPerPage'] as string) : undefined,
        search: req.query['search'] as string | undefined,
        status: req.query['status'] ? (req.query['status'] as Status) : undefined,
        slug: req.query['slug'] ? (req.query['slug'] as string).toLowerCase() : undefined,
        categoryId: this.toId(req.query['categoryId']),
        showAllRecords: req.query['showAllRecords'] !== undefined ? req.query['showAllRecords'] === 'true' : undefined,
        startDate: req.query['startDate'] ? new Date(req.query['startDate'] as string) : undefined,
        endDate: req.query['endDate'] ? new Date(req.query['endDate'] as string) : undefined,
        sortBy: req.query['sortBy'] as string | undefined,
        sortOrder: rawDirection ? (rawDirection.toLowerCase() === 'asc' ? 'asc' : 'desc') : undefined,
      }).filter(([, v]) => v !== undefined)
    );

    const data = await this.unitOfService.MasterEntry.getAll(filters);
    return res.status(200).json({ success: true, message: 'Master entries fetched successfully', data });
  };

  getById = async (req: Request, res: Response): Promise<Response<CustomResponse<MasterEntryDto>>> => {
    const id = parseInt(req.params['id'] as string);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });
    const data = await this.unitOfService.MasterEntry.getById(id);
    return res.status(200).json({ success: true, message: 'Master entry fetched successfully', data });
  };

  getBySlug = async (req: Request, res: Response): Promise<Response<CustomResponse<MasterEntryDto>>> => {
    const slug = (req.params['slug'] as string).toLowerCase();
    const data = await this.unitOfService.MasterEntry.getBySlug(slug);
    return res.status(200).json({ success: true, message: 'Master entry fetched successfully', data });
  };

  create = async (req: Request, res: Response): Promise<Response<CustomResponse<MasterEntryDto>>> => {
    const data = await this.unitOfService.MasterEntry.create(req.body as CreateMasterEntryDto);
    return res.status(201).json({ success: true, message: 'Master entry created successfully', data });
  };

  update = async (req: Request, res: Response): Promise<Response<CustomResponse<MasterEntryDto>>> => {
    const id = parseInt(req.params['id'] as string);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const data = await this.unitOfService.MasterEntry.update(id, req.body as CreateMasterEntryDto);
    return res.status(200).json({ success: true, message: 'Master entry updated successfully', data });
  };

  delete = async (req: Request, res: Response): Promise<Response<CustomResponse<MasterEntryDto>>> => {
    const id = parseInt(req.params['id'] as string);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const data = await this.unitOfService.MasterEntry.delete(id);
    return res.status(200).json({ success: true, message: 'Master entry deleted successfully', data });
  };
}
