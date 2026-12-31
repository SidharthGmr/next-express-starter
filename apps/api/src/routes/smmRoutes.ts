import { Role } from '@prisma/client';
import { Router } from 'express';
import { container } from '../config/ioc.config';
import { TYPES } from '../config/ioc.types';
import { FacebookController } from '../controllers/facebook.controller';
import { SmmPostController } from '../controllers/smm-post.controller';
import { SmmRuleController } from '../controllers/smm-rule.controller';
import { SmmContentController } from '../controllers/smm-content.controller';
import asyncHandler from '../middleware/asyncHandler.middleware';
import { authenticateToken } from '../middleware/authentication.middleware';
import authorization from '../middleware/authorization.middleware';
import { validate } from '../middleware/validate';
import {
  autoPostRuleValidator,
  ingestContentValidator,
  retrySmmPostValidator,
  scheduleSmmPostValidator,
  smmPostValidator,
  updateAutoPostRuleValidator,
  updateSmmPostValidator,
  updateSocialPageActiveValidator,
} from '@pms/types';

const smmRouter = Router();
const facebookController = container.get<FacebookController>(TYPES.FacebookController);
const smmPostController = container.get<SmmPostController>(TYPES.SmmPostController);
const smmRuleController = container.get<SmmRuleController>(TYPES.SmmRuleController);
const smmContentController = container.get<SmmContentController>(TYPES.SmmContentController);

const ADMIN = [Role.SUPER_ADMIN, Role.ADMIN];

/**
 * @swagger
 * tags:
 *   - name: SMM
 *     description: Social media posting - Facebook Page connections and post publishing
 */

/**
 * @swagger
 * /smm/facebook/status:
 *   get:
 *     summary: Integration status (configured, connected accounts/pages)
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 */
smmRouter.get('/facebook/status', authenticateToken, authorization(ADMIN), asyncHandler(facebookController.getStatus));

/**
 * @swagger
 * /smm/facebook/oauth/start:
 *   post:
 *     summary: Mint a single-use OAuth state and return the Facebook dialog URL
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 */
smmRouter.post('/facebook/oauth/start', authenticateToken, authorization(ADMIN), asyncHandler(facebookController.oauthStart));

/**
 * @swagger
 * /smm/facebook/accounts:
 *   get:
 *     summary: Connected Facebook accounts with their Pages
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 */
smmRouter.get('/facebook/accounts', authenticateToken, authorization(ADMIN), asyncHandler(facebookController.listAccounts));

/**
 * @swagger
 * /smm/facebook/accounts/{id}/sync:
 *   post:
 *     summary: Re-read the account's Pages from Meta
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 */
smmRouter.post('/facebook/accounts/:id/sync', authenticateToken, authorization(ADMIN), asyncHandler(facebookController.syncPages));

/**
 * @swagger
 * /smm/facebook/accounts/{id}:
 *   delete:
 *     summary: Disconnect an account (revokes permissions at Meta best-effort)
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 */
smmRouter.delete('/facebook/accounts/:id', authenticateToken, authorization(ADMIN), asyncHandler(facebookController.disconnect));

/**
 * @swagger
 * /smm/facebook/pages:
 *   get:
 *     summary: All known Facebook Pages
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 */
smmRouter.get('/facebook/pages', authenticateToken, authorization(ADMIN), asyncHandler(facebookController.listPages));

/**
 * @swagger
 * /smm/facebook/pages/{id}/active:
 *   patch:
 *     summary: Enable or disable publishing to a Page
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 */
smmRouter.patch(
  '/facebook/pages/:id/active',
  authenticateToken,
  authorization(ADMIN),
  validate(updateSocialPageActiveValidator),
  asyncHandler(facebookController.setPageActive)
);

/**
 * @swagger
 * /smm/posts:
 *   get:
 *     summary: List SMM posts
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 *   post:
 *     summary: Create a post (draft, or scheduled when scheduledAt is set)
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 */
smmRouter.get('/posts', authenticateToken, authorization(ADMIN), asyncHandler(smmPostController.getAll));
smmRouter.post('/posts', authenticateToken, authorization(ADMIN), validate(smmPostValidator), asyncHandler(smmPostController.create));

/**
 * @swagger
 * /smm/posts/{id}:
 *   get:
 *     summary: Get a post with its per-Page outcomes
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 *   put:
 *     summary: Update a draft/scheduled/failed post
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 *   delete:
 *     summary: Delete a draft or cancelled post
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 */
smmRouter.get('/posts/:id', authenticateToken, authorization(ADMIN), asyncHandler(smmPostController.getById));
smmRouter.put('/posts/:id', authenticateToken, authorization(ADMIN), validate(updateSmmPostValidator), asyncHandler(smmPostController.update));
smmRouter.delete('/posts/:id', authenticateToken, authorization(ADMIN), asyncHandler(smmPostController.delete));

/**
 * @swagger
 * /smm/posts/{id}/publish:
 *   post:
 *     summary: Queue the post for immediate publishing
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 */
smmRouter.post('/posts/:id/publish', authenticateToken, authorization(ADMIN), asyncHandler(smmPostController.publishNow));

/**
 * @swagger
 * /smm/posts/{id}/schedule:
 *   post:
 *     summary: Schedule (or reschedule) the post
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 */
smmRouter.post('/posts/:id/schedule', authenticateToken, authorization(ADMIN), validate(scheduleSmmPostValidator), asyncHandler(smmPostController.schedule));

/**
 * @swagger
 * /smm/posts/{id}/cancel:
 *   post:
 *     summary: Cancel a pending post
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 */
smmRouter.post('/posts/:id/cancel', authenticateToken, authorization(ADMIN), asyncHandler(smmPostController.cancel));

/**
 * @swagger
 * /smm/posts/{id}/retry:
 *   post:
 *     summary: Retry failed targets (optionally a subset via targetIds)
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 */
smmRouter.post('/posts/:id/retry', authenticateToken, authorization(ADMIN), validate(retrySmmPostValidator), asyncHandler(smmPostController.retry));

/**
 * @swagger
 * /smm/dashboard:
 *   get:
 *     summary: Posting KPIs, upcoming posts and recent failures
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 */
smmRouter.get('/dashboard', authenticateToken, authorization(ADMIN), asyncHandler(smmPostController.dashboard));

/**
 * @swagger
 * /smm/jobs:
 *   get:
 *     summary: Background job activity log
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 */
smmRouter.get('/jobs', authenticateToken, authorization(ADMIN), asyncHandler(smmPostController.jobs));

/**
 * @swagger
 * /smm/rules:
 *   get:
 *     summary: Auto-post rules
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 *   post:
 *     summary: Create an auto-post rule
 *     tags: [SMM]
 *     security:
 *       - bearerAuth: []
 */
smmRouter.get('/rules', authenticateToken, authorization(ADMIN), asyncHandler(smmRuleController.getAll));
smmRouter.post('/rules', authenticateToken, authorization(ADMIN), validate(autoPostRuleValidator), asyncHandler(smmRuleController.create));

/**
 * @swagger
 * /smm/rules/{id}:
 *   get:
 *     summary: One rule
 *     tags: [SMM]
 *   put:
 *     summary: Update a rule
 *     tags: [SMM]
 *   delete:
 *     summary: Delete a rule
 *     tags: [SMM]
 */
smmRouter.get('/rules/:id', authenticateToken, authorization(ADMIN), asyncHandler(smmRuleController.getById));
smmRouter.put('/rules/:id', authenticateToken, authorization(ADMIN), validate(updateAutoPostRuleValidator), asyncHandler(smmRuleController.update));
smmRouter.delete('/rules/:id', authenticateToken, authorization(ADMIN), asyncHandler(smmRuleController.delete));

/**
 * @swagger
 * /smm/content:
 *   get:
 *     summary: Ingested website content
 *     tags: [SMM]
 *   post:
 *     summary: Manually ingest a URL (extracts title/summary/image) and run the rules
 *     tags: [SMM]
 */
smmRouter.get('/content', authenticateToken, authorization(ADMIN), asyncHandler(smmContentController.getAll));
smmRouter.post('/content', authenticateToken, authorization(ADMIN), validate(ingestContentValidator), asyncHandler(smmContentController.ingest));

/**
 * @swagger
 * /smm/content/{id}:
 *   get:
 *     summary: One content item with the posts it generated
 *     tags: [SMM]
 */
smmRouter.get('/content/:id', authenticateToken, authorization(ADMIN), asyncHandler(smmContentController.getById));

/**
 * @swagger
 * /smm/content/{id}/reprocess:
 *   post:
 *     summary: Reset a content item to PENDING and run the rules again
 *     tags: [SMM]
 */
smmRouter.post('/content/:id/reprocess', authenticateToken, authorization(ADMIN), asyncHandler(smmContentController.reprocess));

export default smmRouter;
