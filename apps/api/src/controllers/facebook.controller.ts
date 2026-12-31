import crypto from 'crypto';
import { Request, Response } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import env from '../config/env';
import logger from '../utils/logger';
import { CustomResponse, SmmOauthStartDto, SmmStatusDto, SocialAccountDto, SocialPageDto } from '@pms/types';
import IUnitOfService from '../services/interfaces/iunitof.service';

function webBaseUrl(): string {
  return (env.APP_PUBLIC_URL || env.CORS_ORIGINS.find((origin) => origin !== '*') || 'http://localhost:3000').replace(/\/$/, '');
}

export class FacebookController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) {}

  getStatus = async (_req: Request, res: Response): Promise<Response<CustomResponse<SmmStatusDto>>> => {
    const data = await this.unitOfService.Facebook.getStatus();
    return res.status(200).json({ success: true, message: 'SMM status fetched successfully', data });
  };

  oauthStart = async (req: Request, res: Response): Promise<Response<CustomResponse<SmmOauthStartDto>>> => {
    const redirectTo = typeof req.body?.redirectTo === 'string' ? req.body.redirectTo : undefined;
    const data = await this.unitOfService.Facebook.startOAuth(req.user!.userId, redirectTo);
    return res.status(200).json({ success: true, message: 'Authorization URL created', data });
  };

  // Public route (Meta redirects the browser here). Validated by the single-use
  // user-bound OAuth state, not by a session.
  oauthCallback = async (req: Request, res: Response): Promise<void> => {
    const base = webBaseUrl();
    const code = req.query['code'] as string | undefined;
    const state = req.query['state'] as string | undefined;
    const fbError = (req.query['error_description'] || req.query['error']) as string | undefined;

    const bounce = (path: string, params: Record<string, string>) => {
      const url = new URL(path, base);
      for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
      res.redirect(url.toString());
    };

    if (fbError || !code || !state) {
      return bounce('/admin/smm-posts/connections', { error: fbError || 'The Facebook connection was cancelled.' });
    }

    try {
      const result = await this.unitOfService.Facebook.completeOAuth({ code, state });
      return bounce(result.redirectTo, { connected: '1' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Connection failed';
      logger.warn('facebook oauth callback failed', { error: message });
      return bounce('/admin/smm-posts/connections', { error: message.slice(0, 300) });
    }
  };

  listAccounts = async (_req: Request, res: Response): Promise<Response<CustomResponse<SocialAccountDto[]>>> => {
    const data = await this.unitOfService.Facebook.listAccounts();
    return res.status(200).json({ success: true, message: 'Accounts fetched successfully', data });
  };

  listPages = async (_req: Request, res: Response): Promise<Response<CustomResponse<SocialPageDto[]>>> => {
    const data = await this.unitOfService.Facebook.listPages();
    return res.status(200).json({ success: true, message: 'Pages fetched successfully', data });
  };

  syncPages = async (req: Request, res: Response): Promise<Response<CustomResponse<SocialPageDto[]>>> => {
    const data = await this.unitOfService.Facebook.syncAccountPages(req.params['id'] as string);
    return res.status(200).json({ success: true, message: 'Pages synced successfully', data });
  };

  disconnect = async (req: Request, res: Response): Promise<Response<CustomResponse<void>>> => {
    await this.unitOfService.Facebook.disconnectAccount(req.params['id'] as string);
    return res.status(200).json({ success: true, message: 'Account disconnected successfully' });
  };

  setPageActive = async (req: Request, res: Response): Promise<Response<CustomResponse<SocialPageDto>>> => {
    const data = await this.unitOfService.Facebook.setPageActive(req.params['id'] as string, Boolean(req.body?.isActive));
    return res.status(200).json({ success: true, message: 'Page updated successfully', data });
  };

  // Public cron endpoint, guarded by SMM_CRON_SECRET (constant-time compare).
  cronTick = async (req: Request, res: Response): Promise<Response> => {
    const secret = env.SMM_CRON_SECRET;
    if (!secret) return res.status(404).json({ success: false, message: 'Not found' });

    const header = req.headers.authorization;
    const provided = header?.startsWith('Bearer ') ? header.slice(7) : (req.headers['x-cron-secret'] as string | undefined);
    const expected = Buffer.from(secret);
    const received = Buffer.from(provided ?? '');
    if (received.length !== expected.length || !crypto.timingSafeEqual(expected, received)) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const data = await this.unitOfService.SmmWorker.tick();
    return res.status(200).json({ success: true, message: 'Tick completed', data });
  };
}
