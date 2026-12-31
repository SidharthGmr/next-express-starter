import { Router } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import { FacebookController } from '../controllers/facebook.controller';
import { SmmContentController } from '../controllers/smm-content.controller';
import asyncHandler from '../middleware/asyncHandler.middleware';
import { validate } from '../middleware/validate';
import { ingestContentValidator } from '@pms/types';

// Mounted BEFORE the clientId gate (see index.ts): Meta's browser redirect, the
// cron pinger and the website's content webhook cannot carry the shared header.
// Each route has its own guard - the single-use OAuth state, SMM_CRON_SECRET
// and SMM_WEBHOOK_SECRET respectively.
const smmPublicRouter = Router();
const facebookController = container.get<FacebookController>(TYPES.FacebookController);
const smmContentController = container.get<SmmContentController>(TYPES.SmmContentController);

smmPublicRouter.get('/smm/facebook/oauth/callback', asyncHandler(facebookController.oauthCallback));
smmPublicRouter.post('/smm/cron/tick', asyncHandler(facebookController.cronTick));
smmPublicRouter.get('/smm/cron/tick', asyncHandler(facebookController.cronTick));
smmPublicRouter.post('/smm/content/webhook', validate(ingestContentValidator), asyncHandler(smmContentController.webhook));

export default smmPublicRouter;
