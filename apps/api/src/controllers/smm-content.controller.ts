import crypto from 'crypto';
import { ContentStatus, ContentType } from '@prisma/client';
import { Request, Response } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import env from '../config/env';
import { ContentFilterParams, ContentItemDto, CustomResponse, IngestContentModel, ListResponseDto } from '@pms/types';
import IUnitOfService from '../services/interfaces/iunitof.service';

export class SmmContentController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) {}

  getAll = async (req: Request, res: Response): Promise<Response<CustomResponse<ListResponseDto<ContentItemDto>>>> => {
    const filters: ContentFilterParams = Object.fromEntries(
      Object.entries({
        page: req.query['page'] ? parseInt(req.query['page'] as string) : undefined,
        recordPerPage: req.query['recordPerPage'] ? parseInt(req.query['recordPerPage'] as string) : undefined,
        search: req.query['search'] as string | undefined,
        status: req.query['status'] ? (req.query['status'] as ContentStatus) : undefined,
        type: req.query['type'] ? (req.query['type'] as ContentType) : undefined,
      }).filter(([, v]) => v !== undefined)
    );
    const data = await this.unitOfService.SmmContent.getAll(filters);
    return res.status(200).json({ success: true, message: 'Content fetched successfully', data });
  };

  getById = async (req: Request, res: Response): Promise<Response<CustomResponse<ContentItemDto>>> => {
    const data = await this.unitOfService.SmmContent.getById(req.params['id'] as string);
    return res.status(200).json({ success: true, message: 'Content fetched successfully', data });
  };

  ingest = async (req: Request, res: Response): Promise<Response<CustomResponse<ContentItemDto>>> => {
    const data = await this.unitOfService.SmmContent.ingest(req.body as IngestContentModel, 'MANUAL');
    return res.status(201).json({ success: true, message: 'Content ingested and queued for processing', data });
  };

  reprocess = async (req: Request, res: Response): Promise<Response<CustomResponse<ContentItemDto>>> => {
    const data = await this.unitOfService.SmmContent.reprocess(req.params['id'] as string);
    return res.status(200).json({ success: true, message: 'Content queued for reprocessing', data });
  };

  /** Public route; its own guard because Meta-style webhooks can't send the clientId header. */
  webhook = async (req: Request, res: Response): Promise<Response<CustomResponse<ContentItemDto>>> => {
    const secret = env.SMM_WEBHOOK_SECRET;
    if (!secret) return res.status(404).json({ success: false, message: 'Not found' });

    const header = req.headers['x-webhook-secret'];
    const bearer = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : undefined;
    const provided = typeof header === 'string' ? header : bearer;
    if (!provided || provided.length !== secret.length || !crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(secret))) {
      return res.status(401).json({ success: false, message: 'Invalid webhook secret' });
    }

    const data = await this.unitOfService.SmmContent.ingest(req.body as IngestContentModel, 'WEBHOOK');
    return res.status(202).json({ success: true, message: 'Content accepted', data });
  };
}
