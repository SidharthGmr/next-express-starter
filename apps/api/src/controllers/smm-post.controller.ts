import { JobStatus, SmmPostStatus } from '@prisma/client';
import { Request, Response } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import {
  CreateSmmPostModel,
  CustomResponse,
  ListResponseDto,
  RetrySmmPostModel,
  ScheduleSmmPostModel,
  SmmDashboardDto,
  SmmJobDto,
  SmmJobFilterParams,
  SmmPostDto,
  SmmPostFilterParams,
  UpdateSmmPostModel,
} from '@pms/types';
import IUnitOfService from '../services/interfaces/iunitof.service';

export class SmmPostController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) {}

  getAll = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<SmmPostDto>>>> => {
    const rawDirection = (req.query['sortDirection'] || req.query['sortOrder']) as string | undefined;

    const filters: SmmPostFilterParams = Object.fromEntries(
      Object.entries({
        page: req.query['page'] ? parseInt(req.query['page'] as string) : undefined,
        recordPerPage: req.query['recordPerPage'] ? parseInt(req.query['recordPerPage'] as string) : undefined,
        search: req.query['search'] as string | undefined,
        status: req.query['status'] ? (req.query['status'] as SmmPostStatus) : undefined,
        pageId: req.query['pageId'] as string | undefined,
        showAllRecords: req.query['showAllRecords'] !== undefined ? req.query['showAllRecords'] === 'true' : undefined,
        startDate: req.query['startDate'] ? new Date(req.query['startDate'] as string) : undefined,
        endDate: req.query['endDate'] ? new Date(req.query['endDate'] as string) : undefined,
        scheduledFrom: req.query['scheduledFrom'] as string | undefined,
        scheduledTo: req.query['scheduledTo'] as string | undefined,
        sortBy: req.query['sortBy'] as string | undefined,
        sortOrder: rawDirection ? (rawDirection.toLowerCase() === 'asc' ? 'asc' : 'desc') : undefined,
      }).filter(([, v]) => v !== undefined)
    );

    const data = await this.unitOfService.SmmPost.getAll(filters);
    return res.status(200).json({ success: true, message: 'Posts fetched successfully', data });
  };

  getById = async (req: Request, res: Response): Promise<Response<CustomResponse<SmmPostDto>>> => {
    const data = await this.unitOfService.SmmPost.getById(req.params['id'] as string);
    return res.status(200).json({ success: true, message: 'Post fetched successfully', data });
  };

  create = async (req: Request, res: Response): Promise<Response<CustomResponse<SmmPostDto>>> => {
    const data = await this.unitOfService.SmmPost.create(req.body as CreateSmmPostModel, req.user!.userId);
    return res.status(201).json({ success: true, message: 'Post created successfully', data });
  };

  update = async (req: Request, res: Response): Promise<Response<CustomResponse<SmmPostDto>>> => {
    const data = await this.unitOfService.SmmPost.update(req.params['id'] as string, req.body as UpdateSmmPostModel, req.user!.userId);
    return res.status(200).json({ success: true, message: 'Post updated successfully', data });
  };

  delete = async (req: Request, res: Response): Promise<Response<CustomResponse<void>>> => {
    await this.unitOfService.SmmPost.delete(req.params['id'] as string);
    return res.status(200).json({ success: true, message: 'Post deleted successfully' });
  };

  publishNow = async (req: Request, res: Response): Promise<Response<CustomResponse<SmmPostDto>>> => {
    const data = await this.unitOfService.SmmPost.publishNow(req.params['id'] as string, req.user!.userId);
    return res.status(200).json({ success: true, message: 'Post queued for publishing', data });
  };

  schedule = async (req: Request, res: Response): Promise<Response<CustomResponse<SmmPostDto>>> => {
    const data = await this.unitOfService.SmmPost.schedule(req.params['id'] as string, req.body as ScheduleSmmPostModel, req.user!.userId);
    return res.status(200).json({ success: true, message: 'Post scheduled successfully', data });
  };

  cancel = async (req: Request, res: Response): Promise<Response<CustomResponse<SmmPostDto>>> => {
    const data = await this.unitOfService.SmmPost.cancel(req.params['id'] as string, req.user!.userId);
    return res.status(200).json({ success: true, message: 'Post cancelled successfully', data });
  };

  retry = async (req: Request, res: Response): Promise<Response<CustomResponse<SmmPostDto>>> => {
    const data = await this.unitOfService.SmmPost.retry(req.params['id'] as string, req.body as RetrySmmPostModel | undefined, req.user!.userId);
    return res.status(200).json({ success: true, message: 'Post queued for retry', data });
  };

  dashboard = async (_req: Request, res: Response): Promise<Response<CustomResponse<SmmDashboardDto>>> => {
    const data = await this.unitOfService.SmmPost.dashboard();
    return res.status(200).json({ success: true, message: 'Dashboard fetched successfully', data });
  };

  jobs = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<SmmJobDto>>>> => {
    const filters: SmmJobFilterParams = Object.fromEntries(
      Object.entries({
        page: req.query['page'] ? parseInt(req.query['page'] as string) : undefined,
        recordPerPage: req.query['recordPerPage'] ? parseInt(req.query['recordPerPage'] as string) : undefined,
        search: req.query['search'] as string | undefined,
        status: req.query['status'] ? (req.query['status'] as JobStatus) : undefined,
        type: req.query['type'] as string | undefined,
      }).filter(([, v]) => v !== undefined)
    );
    const data = await this.unitOfService.SmmWorker.listJobs(filters);
    return res.status(200).json({ success: true, message: 'Jobs fetched successfully', data });
  };
}
