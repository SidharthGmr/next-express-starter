import { Role } from "@prisma/client";
import { Router } from "express";
import { container } from "../config/ioc.config";
import { TYPES } from "../config/ioc.types";
import { MasterEntryController } from "../controllers/master-entry.controller";
import asyncHandler from "../middleware/asyncHandler.middleware";
import { authenticateToken } from "../middleware/authentication.middleware";
import authorization from "../middleware/authorization.middleware";
import { validate } from "../middleware/validate";
import { masterEntryValidator, updateMasterEntryValidator } from "@pms/types";

const masterEntryRouter = Router();
const masterEntryController = container.get<MasterEntryController>(TYPES.MasterEntryController);

const ADMIN = [Role.SUPER_ADMIN, Role.ADMIN];

/**
 * @swagger
 * tags:
 *   - name: MasterEntry
 *     description: Master data entries (e.g. size, color), optionally scoped to a category
 */

/**
 * @swagger
 * /master-entries:
 *   get:
 *     summary: Get master entries
 *     tags: [MasterEntry]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Matches entry name or slug
 *       - in: query
 *         name: slug
 *         schema:
 *           type: string
 *         example: size
 *         description: Exact stable slug
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: integer
 *         description: Entries usable by this category (unscoped entries included)
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [Published, Draft, Trash]
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: recordPerPage
 *         schema:
 *           type: integer
 *       - in: query
 *         name: showAllRecords
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Master entries fetched successfully
 */
masterEntryRouter.get("/", authenticateToken, asyncHandler(masterEntryController.getAll));

/**
 * @swagger
 * /master-entries/slug/{slug}:
 *   get:
 *     summary: Get a master entry by its stable slug
 *     tags: [MasterEntry]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         example: size
 *     responses:
 *       200:
 *         description: Master entry fetched successfully
 *       404:
 *         description: Master entry not found
 */
masterEntryRouter.get("/slug/:slug", authenticateToken, asyncHandler(masterEntryController.getBySlug));

/**
 * @swagger
 * /master-entries/{id}:
 *   get:
 *     summary: Get a master entry by ID
 *     tags: [MasterEntry]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Master entry fetched successfully
 *       404:
 *         description: Master entry not found
 */
masterEntryRouter.get("/:id", authenticateToken, asyncHandler(masterEntryController.getById));

/**
 * @swagger
 * /master-entries:
 *   post:
 *     summary: Create a master entry
 *     tags: [MasterEntry]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, slug]
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Size"
 *               slug:
 *                 type: string
 *                 example: "size"
 *                 description: Lowercase stable key (letters, numbers, hyphens)
 *               categoryId:
 *                 type: integer
 *                 nullable: true
 *               status:
 *                 type: string
 *                 enum: [Published, Draft, Trash]
 *               displayOrder:
 *                 type: integer
 *                 nullable: true
 *     responses:
 *       201:
 *         description: Master entry created successfully
 *       400:
 *         description: Validation error
 */
masterEntryRouter.post("/", authenticateToken, authorization(ADMIN), validate(masterEntryValidator), asyncHandler(masterEntryController.create));

/**
 * @swagger
 * /master-entries/{id}:
 *   put:
 *     summary: Update a master entry
 *     tags: [MasterEntry]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               slug:
 *                 type: string
 *               categoryId:
 *                 type: integer
 *                 nullable: true
 *               status:
 *                 type: string
 *                 enum: [Published, Draft, Trash]
 *               displayOrder:
 *                 type: integer
 *                 nullable: true
 *     responses:
 *       200:
 *         description: Master entry updated successfully
 *       404:
 *         description: Master entry not found
 */
masterEntryRouter.put("/:id", authenticateToken, authorization(ADMIN), validate(updateMasterEntryValidator), asyncHandler(masterEntryController.update));

/**
 * @swagger
 * /master-entries/{id}:
 *   delete:
 *     summary: Delete a master entry (soft delete - sets status to Trash)
 *     tags: [MasterEntry]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema:
 *           type: string
 *         required: true
 *         description: Enter Client Id
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Master entry deleted successfully
 *       404:
 *         description: Master entry not found
 */
masterEntryRouter.delete("/:id", authenticateToken, authorization(ADMIN), asyncHandler(masterEntryController.delete));

export default masterEntryRouter;
