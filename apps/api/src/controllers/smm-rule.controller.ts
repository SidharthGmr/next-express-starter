import { Request, Response } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import { AutoPostRuleDto, CreateAutoPostRuleModel, CustomResponse, UpdateAutoPostRuleModel } from '@pms/types';
import IUnitOfService from '../services/interfaces/iunitof.service';

export class SmmRuleController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) {}

  getAll = async (_req: Request, res: Response): Promise<Response<CustomResponse<AutoPostRuleDto[]>>> => {
    const data = await this.unitOfService.SmmRule.getAll();
    return res.status(200).json({ success: true, message: 'Rules fetched successfully', data });
  };

  getById = async (req: Request, res: Response): Promise<Response<CustomResponse<AutoPostRuleDto>>> => {
    const data = await this.unitOfService.SmmRule.getById(req.params['id'] as string);
    return res.status(200).json({ success: true, message: 'Rule fetched successfully', data });
  };

  create = async (req: Request, res: Response): Promise<Response<CustomResponse<AutoPostRuleDto>>> => {
    const data = await this.unitOfService.SmmRule.create(req.body as CreateAutoPostRuleModel, req.user!.userId);
    return res.status(201).json({ success: true, message: 'Rule created successfully', data });
  };

  update = async (req: Request, res: Response): Promise<Response<CustomResponse<AutoPostRuleDto>>> => {
    const data = await this.unitOfService.SmmRule.update(req.params['id'] as string, req.body as UpdateAutoPostRuleModel);
    return res.status(200).json({ success: true, message: 'Rule updated successfully', data });
  };

  delete = async (req: Request, res: Response): Promise<Response<CustomResponse<void>>> => {
    await this.unitOfService.SmmRule.delete(req.params['id'] as string);
    return res.status(200).json({ success: true, message: 'Rule deleted successfully' });
  };
}
