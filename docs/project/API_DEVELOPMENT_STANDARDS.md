# API Development Standards — `@pms/api`

The contract a developer must follow to add or change a backend module. Everything here is derived from existing code; file paths are given as evidence.

---

## 1. API Structure

| Concern | Location | Count | Naming |
|---|---|---|---|
| Route declarations + Swagger JSDoc | `src/routes/*Routes.ts` | 32 | `camelCaseRoutes.ts` (`health.routes.ts`, `index.routes.ts` excepted) |
| Route mounting | `src/routes/index.routes.ts` | 1 | `routes.use('/plural-kebab', router)` |
| Controllers | `src/controllers/*.controller.ts` | 30 | `kebab-case.controller.ts`, class `PascalCaseController` |
| Service interfaces | `src/services/interfaces/I*.service.ts` | 34 | `IPascalCase.service.ts` |
| Services | `src/services/*.service.ts` | 33 | `kebab-case.service.ts`, class `PascalCaseService` |
| Service aggregate | `src/services/unitOfService.ts` | 1 | `IUnitOfService` |
| Repository interfaces | `src/repository/interfaces/i*.repository.ts` | 30 | lower-case `i` prefix |
| Repositories | `src/repository/*.repository.ts` | 30 | `kebab-case.repository.ts` |
| Repository aggregate | `src/repository/unitofwork.repository.ts` | 1 | `IUnitOfWork` + `.transaction()` |
| Middleware | `src/middleware/*.middleware.ts`, `validate.ts` | 9 | — |
| Exceptions | `src/exceptions/*.ts` | 7 | — |
| DI | `src/config/ioc.types.ts`, `src/config/ioc.config.ts` | 2 | `TYPES.IThingService` / `TYPES.ThingController` |
| Utilities | `src/utils/*`, `src/utils/email/*` | — | — |
| Shared contracts | **`packages/types`**, not the API | — | DTO / model / params / enum / validator |

> **`src/schemas/*.ts` is legacy.** Those six files predate the shared package. New validation belongs in `packages/types/src/validator`.

---

## 2. API Development Pattern

### 2.1 The seven steps, with real code

#### Step 1 — Declare the endpoint (`src/routes/categoryRoutes.ts`)

```ts
const categoryRouter = Router();
const categoryController = container.get<CategoryController>(TYPES.CategoryController);
const STAFF_ROLES = [Role.SUPER_ADMIN, Role.ADMIN, Role.STAFF];

categoryRouter.post(
  '/',
  authenticateToken,              // 1. who is this?
  authorization(STAFF_ROLES),     // 2. are they allowed?
  storeRequiredMiddleware,        // 3. do they have a tenant?
  validate(categoryValidator),    // 4. is the payload shaped right?
  asyncHandler(categoryController.create)
);
```

**The order of those four is load-bearing.** `authenticateToken` populates `req.user`; `authorization` reads it; `storeRequiredMiddleware` reads `req.user.storeCode`.

#### Step 2 — Validate (`packages/types/src/validator/category.validator.ts`)

Each entity exports **a flat field schema and wrapped request schemas** from one file:

```ts
export const categoryFields = z.object({ /* flat — used by react-hook-form */ });
export const categoryValidator       = z.object({ body: categoryFields });            // POST
export const updateCategoryValidator = z.object({ body: categoryFields.partial() });  // PUT
```

The flat schema is what the browser form resolver consumes; the wrapped one is what `validate()` parses, because it parses `{ body, query, params }`. One source of truth, two shapes.

`validate()` (`src/middleware/validate.ts`) **replaces** `req.body`/`req.query`/`req.params` with the parsed values. That is what stops a body from smuggling extra columns (`role`, `storeCode`, `isActive`) past validation into a Prisma spread. Express 5 exposes `req.query` through a getter, so it is reassigned with `Object.defineProperty`.

#### Step 3 — Authenticate and authorize

See `TECHNICAL_ARCHITECTURE.md §6`. In short: JWT must be `type: 'access'`, its `sid` must match a live `UserSession`, and the plan must not have expired (402 `PLAN_EXPIRED`), except on routes using `authenticateTokenNoPlanCheck` (logout, sessions, `GET /stores/my-store`).

#### Step 4 — Controller (`src/controllers/category.controller.ts`)

A controller does exactly four things: guard the token-derived context, parse query/params, call **one** service method, and shape the envelope.

```ts
export class CategoryController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) {}

  create = async (req: Request, res: Response): Promise<Response<CustomResponse<CategoryResponseDto>>> => {
    const storeCode = req.user?.storeCode;
    if (!storeCode) return res.status(400).json(MISSING_STORE_CODE);

    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const body = req.body as CategoryModel;
    const category = await this.unitOfService.Category.create(body, storeCode, userId);
    return res.status(201).json({ success: true, message: 'Category created successfully', data: category });
  };
}
```

**Rules**
- Methods are **arrow-function class properties**, so `this` survives being passed to `asyncHandler`.
- `storeCode` and `userId` come from `req.user` only — **never** from the body.
- Reuse `MISSING_STORE_CODE` / `MISSING_USER_ID` from `src/constants/responses.ts`; the web client matches on those messages.
- No `try/catch` — `asyncHandler` forwards rejections to `errorHandler`.
- No Prisma import in a controller.

#### Step 5 — Service (`src/services/category.service.ts`)

Business rules, cross-entity invariants and transactions live here.

```ts
@injectable()
export class CategoryService implements ICategoryService {
  constructor(@inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork) {}

  async create(data: CategoryModel, storeCode: string, userId: string): Promise<CategoryResponseDto> {
    if (data.parentId != null) await this.assertParentIsUsable(data.parentId, storeCode);

    return this.unitOfWork.transaction((tx) =>
      tx.category.create({
        data: { name: data.name, storeCode, createdById: userId, /* … */ },
        select: categorySelect,   // the projection the repository exports
      })
    );
  }
}
```

Observed service responsibilities:
- Existence checks that become `NotFoundError`.
- Invariants the database cannot express — self-parenting, hierarchy cycles, "category still has products" (`ConflictError`).
- Soft delete, which is an UPDATE, so `onDelete: Restrict` never fires and the in-use checks must be explicit.
- Normalising free-text query values (`sortDirection`) before they reach Prisma.
- Writing through `transactionClient` for multi-table work — and then using the **same `select` projection** the repository exports.

#### Step 6 — Repository (`src/repository/category.repository.ts`)

Prisma only. No business rules, no throwing.

```ts
const SORTABLE_COLUMNS = new Set(['name', 'status', 'displayOrder', 'createdAt', 'updatedAt']);

export const categorySelect = {
  id: true, name: true, description: true, images: true, parentId: true,
  status: true, displayOrder: true, createdAt: true, updatedAt: true,
  deletedAt: true, createdById: true, updatedById: true, deletedById: true,
  storeCode: false,   // withheld
  metadata: false,    // withheld
} satisfies Prisma.categorySelect;
```

**Rules**
- Every query passes an explicit `select`; a method that omits it returns the whole row and `tsc` cannot see the difference.
- The projection is **exported**, because services write through `transactionClient` and must withhold the same fields.
- Client-driven `sortBy` is validated against an allow-list; anything else silently falls back.
- Use `findFirst` (not `findUnique`) when a `deletedAt: null` predicate is needed, because it is not part of the unique key.
- List reads do `Promise.all([findMany, count])` and return `{ totalRecord, data }`.

#### Step 7 — Responses

Success and failure both use the `CustomResponse<T>` envelope (§3).

### 2.2 A transactional module — `OrderService.create`

`POST /orders` demonstrates the pattern at full weight (`src/services/order.service.ts`, lines ~72–340):

1. Resolve each line's current price through `PriceHistory` and the variant pricing helpers (`src/utils/variant-pricing.ts`).
2. Compute money with the **shared** pipeline so the browser preview and the server agree exactly.
3. Open `unitOfWork.transaction()`.
4. Insert `order` + `orderItem` rows.
5. Append `stockHistory` movements and reduce variant stock.
6. Call `notificationService.notifyLowStock(...)` when a variant crosses `lowStockThreshold`.
7. Call `accountingPostingService.postSale(orderId, storeCode, createdById, tx)` **inside the same transaction**.
8. Dispatch the `order-placed` email outside the critical path (failures return `null` and never roll back a sale).

### 2.3 A posting module — `AccountingPostingService`

```ts
async postSale(orderId: number, storeCode: string, createdById: string, tx: Prisma.TransactionClient): Promise<number | null>
```

- Returns `null` when the store has not configured accounting yet (`isConfigured()`), so posting is opt-in per tenant.
- Resolves `systemKey` → `ledgerAccount.id` so renaming an account cannot break a rule.
- Builds lines with the pure shared functions in `packages/types/src/common/posting-rules.ts`.
- Writes one `journalEntry` with `sourceType`/`sourceId` set; the `@@unique([storeCode, sourceType, sourceId])` constraint makes a repeat call a no-op rather than a double posting.
- Siblings: `postReceipt`, `postPurchase`, `postSalesReturn`, `postMoneyMovement`, `backfill`.

---

## 3. API Response Standards

Every response is `CustomResponse<T>` (`packages/types/src/dto/custom-response.ts`):

```ts
interface CustomResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: string[];     // string[] by contract — ErrorHandlerService joins it for display
  errorCode?: string;
}
```

| Case | Status | Body | Produced by |
|---|---|---|---|
| Created | 201 | `{ success: true, message: 'X created successfully', data: <Dto> }` | Controller |
| Read / updated / deleted | 200 | `{ success: true, message: '…', data: <Dto> }` | Controller |
| Paginated list | 200 | `{ success: true, message: '…', data: { totalRecord: number, data: T[] \| null } }` | Controller + `ListResponseDto<T>` |
| Validation failure | 400 | `{ success: false, message: <first issue>, errors: ['field: message', …] }` | `validate()` |
| Missing store on token | 400 | `MISSING_STORE_CODE` | `constants/responses.ts` |
| Duplicate / bad relation | 400 | `{ success: false, message: 'A brand name with this name already exists.' }` | `errorHandler` (P2002/P2003) |
| Unauthenticated | 401 | `{ success: false, message: 'Token missing' \| 'Invalid or expired token' \| 'Session has expired or been revoked. Please login again.' }` | `authentication.middleware.ts` |
| Bad/missing clientId | 401 | `{ success: false, message: 'Invalid or missing ClientId header' }` | `clientid.middleware.ts` |
| Plan expired | 402 | `{ success: false, message: 'Your plan has expired…', errorCode: 'PLAN_EXPIRED' }` | `authentication.middleware.ts` |
| Forbidden (role) | 403 | `{ success: false, message: 'Not enough permissions' }` | `authorization.middleware.ts` |
| Forbidden (no store) | 403 | `{ success: false, message: 'You must be assigned to a store…' }` | `store-required.middleware.ts` |
| Not found | 404 | `{ success: false, message: 'Category not found' }` | Service `NotFoundError` / `errorHandler` P2025 |
| Unknown route | 404 | `{ success: false, message: 'Cannot GET /nope' }` | 404 handler in `index.ts` |
| Conflict | 409 | `{ success: false, message: 'Cannot delete this category — 3 products still belong to it.' }` | Service `ConflictError` |
| Rate limited | 429 | `{ success: false, message: 'Too many requests…' }` | `rateLimiter.middleware.ts` |
| Server error | 500 | `{ success: false, message: 'Server error, please try again later', errorCode: '<requestId>' }` | `errorHandler` |

**Notes**
- The 401 message is deliberately identical for a missing and a wrong `clientId`.
- A 500 withholds the real message in production and quotes the request id as `errorCode` — search the logs for it.
- Every response carries an `x-request-id` header.
- A JSON body over `JSON_BODY_LIMIT` (default `1mb`) is rejected; malformed JSON becomes a 400.

---

## 4. Pagination, Filtering and Sorting

### 4.1 The parameter contract

`PageFilterParams` (`packages/types/src/params/page.params.ts`) is the base every entity filter extends:

```ts
interface PageFilterParams {
  search?: string;
  startDate?: Date | string | null;
  endDate?: Date | string | null;
  page?: number;
  recordPerPage?: number;
  showAllRecords?: boolean;
  storeCode?: string;
  sortBy?: string | null;
  sortDirection?: string | null;
}
```

**Page-based, not cursor-based.** Defaults: `page = 1`, `recordPerPage = 10` in the repository (the web client sends `NEXT_PUBLIC_DEFAULT_RECORD_PER_PAGE`, default 25).

### 4.2 Controller → Prisma

```ts
// Controller: build a filter object with every undefined key removed
const filters: CategoryFilterParams = Object.fromEntries(
  Object.entries({
    page: req.query['page'] ? parseInt(req.query['page'] as string) : undefined,
    recordPerPage: ...,
    search: req.query['search'] as string | undefined,
    status: parseStatusQuery(req.query['status']),
    includeDeleted: req.query['includeDeleted'] === 'true' ? true : undefined,
    startDate: req.query['startDate'] ? new Date(...) : undefined,
    endDate: ...,
    storeCode,                                   // always from the token
    sortBy: req.query['sortBy'] as string | undefined,
    // the client sends `sortDirection`; `sortOrder` is accepted as an alias
    sortDirection: (req.query['sortDirection'] || req.query['sortOrder']) as string | undefined,
  }).filter(([, v]) => v !== undefined)
);
```

```ts
// Repository: translate to Prisma
if (filters.includeDeleted !== true) where.deletedAt = null;
if (filters.search)   where.OR = [{ name: { contains: filters.search, mode: 'insensitive' } }];
if (filters.status !== undefined)    where.status = filters.status as StatusEnum;
if (filters.storeCode !== undefined) where.storeCode = filters.storeCode;
if (filters.startDate != null || filters.endDate != null) {
  where.createdAt = { ...(filters.startDate != null && { gte: filters.startDate }),
                      ...(filters.endDate   != null && { lte: filters.endDate }) };
}

const showAll = filters?.showAllRecords === true;
const skip = showAll ? undefined : (page - 1) * limit;
const take = showAll ? undefined : limit;

const column = SORTABLE_COLUMNS.has(sortBy) ? sortBy : 'createdAt';
const orderBy = [{ [column]: direction }, { id: 'desc' }];   // id tie-break = stable paging

const [data, total] = await Promise.all([
  prisma.category.findMany({ where, orderBy, ...(skip !== undefined && { skip }),
                             ...(take !== undefined && { take }), select: categorySelect }),
  prisma.category.count({ where }),
]);
return { totalRecord: total, data };
```

### 4.3 Rules

1. **Total count is always returned** as `totalRecord`; there is no separate metadata object.
2. **Sorting is allow-listed** per repository (`SORTABLE_COLUMNS`); an unknown column falls back rather than failing the query.
3. **Always add an `id` tie-break** to `orderBy`, or rows can repeat or vanish across pages.
4. **Newest-first is the default** so a freshly created record lands on page one.
5. `showAllRecords=true` disables paging — intended for dropdown sources. *(Gap: there is no server-side ceiling on this.)*
6. **`storeCode` is injected by the controller from the token**, never read from the query — except on the deliberately public `/…/public` listings, which take it from the query and force `status: Published`, `includeDeleted: false`.
7. Special sentinels are parsed in the controller, not the repository: `parentId=root` / `parentId=null` means "top level".

---

## 5. Swagger / OpenAPI

### 5.1 Configuration

`src/config/swagger.ts` builds an **OpenAPI 3.0.0** definition (`swagger-jsdoc` 6.3.0):

- `info.title: 'PMS API'`, `version: '1.0.0'`, and a description that states the global 402 `PLAN_EXPIRED` behaviour.
- `servers: [{ url: '/' }]` — relative, so the UI targets whatever origin served the page rather than baking in `localhost`.
- `components.securitySchemes.bearerAuth` = HTTP bearer, JWT.
- Reusable `components.schemas`: `User`, `LoginRequest`, `Staff`, `CreateStaffRequest`, and others.
- `relaxSpecForLocalMode(...)` strips the auth requirement from the served spec when `SITE_MODE=local`.

Serving (`index.ts`):

| Path | Content | Gate |
|---|---|---|
| `GET /swagger.json` | the generated spec | `ENABLE_API_DOCS` |
| `GET /api` | a hand-written HTML page loading Swagger UI 5 from unpkg | `ENABLE_API_DOCS` |

Swagger UI is served from CDN assets rather than `swagger-ui-express`'s static middleware, whose asset paths break under serverless bundling on Vercel. The helmet CSP is scoped to exactly that: `script-src`/`style-src` allow `'self'`, `'unsafe-inline'` and `https://unpkg.com`.

`ENABLE_API_DOCS` defaults to **on outside production, off in production** — a full route map is a reconnaissance aid.

### 5.2 Documentation conventions

Each route file carries JSDoc above each handler:

```
/**
 * @swagger
 * /categories:
 *   post:
 *     summary: Create a new category
 *     description: storeCode and createdById are taken from the authenticated user's token, never from the body.
 *     tags: [Category]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *     requestBody: …
 *     responses:
 *       201: { description: Category created successfully }
 *       400: { description: Validation failed, or the parent category does not exist in this store }
 *       401: { description: Missing or expired access token, or no userId on the token }
 *       403: { description: Not enough permissions, or the user has no store assigned }
 */
```

**House rules (enforced by review, visible throughout the route files)**
1. The `clientId` header is documented as a required parameter on every gated route.
2. **No `description` on individual `parameters` entries or `requestBody` properties** — only on the operation itself.
3. **`responses` lists only the status codes the controller, service or repository can actually emit.** Do not pad with 500.
4. `security: [{ bearerAuth: [] }]` on every authenticated route.
5. Resource members are declared in a fixed order in every layer: **create → getAll → getById → update → delete**, then extras.

### 5.3 Documentation gaps (**Partially implemented**)

| Gap | Detail |
|---|---|
| `tags` list is stale | `swagger.ts` declares 13 tags; the API now has ~30 modules. Estimates, expenses, ledger accounts, journal entries, financial years, taxes, notifications, suppliers, purchases, settings, email templates and subscribers are tagged inline in the route files but absent from the central list. |
| `Staff` schema is wrong | The reusable `Staff`/`CreateStaffRequest` schemas still show a `storeId: integer` field; the live model keys on `storeCode`. |
| No API versioning | Routes are mounted at the root (`/categories`, `/orders`). There is no `/v1` prefix and no version negotiation. |
| Response bodies are described, not schematised | Most `responses` entries carry only a `description`, not a `$ref` to a response schema, so the spec cannot be used to generate a typed client. |
| Uneven coverage | `categoryRoutes.ts` and `brandNameRoutes.ts` are thoroughly documented; several accounting routes carry shorter blocks. |

---

## 6. Endpoint Inventory

All paths are relative to the API root. ✔ = `authenticateToken`; **S** = `storeRequiredMiddleware`.

| Base | Method & path | Auth |
|---|---|---|
| `/auth` | `POST /login`, `POST /signup`, `POST /refresh-token`, `POST /refreshToken`, `POST /otp/send`, `POST /verify-otp`, `POST /verify-token`, `POST /forgot-password`, `POST /reset-password` | public (strict rate limits) |
| | `POST /create-user`, `POST /logout`, `POST /logout-all`, `GET /sessions`, `DELETE /sessions/:sessionId` | ✔ |
| `/users` | `GET /`, `GET /email/:email`, `GET /:userId`, `PUT /:userId`, `DELETE /:userId`, `PUT /role/:userId`, `PUT /status/:userId`, `PUT /active-status/:userId`, `PUT /super-admin/update`, `PUT /profile` | ✔ |
| `/health` | `GET /check` | ✔ |
| `/categories` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id` | ✔ S |
| | `GET /public` | public |
| `/brand-names` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id` | ✔ S |
| | `GET /public` | public |
| `/products` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `GET /reports/low-stock` | ✔ S |
| | `GET /public` | public |
| `/product-variants` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `GET /product/:productId`, `GET /product/:productId/effective` | ✔ S |
| | `GET /public` | public |
| `/price-histories` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `GET /summary/:variantId`, `GET /variant/:variantId` | ✔ S |
| `/master-attributes` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `GET /code/:code` | ✔ |
| `/master-entries` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id` | ✔ |
| `/taxes` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id` | ✔ |
| `/suppliers` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id` | ✔ |
| `/purchases` | `POST /`, plus two `GET` listings | ✔ |
| `/orders` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `GET /customer/:customerId`, `GET /number/:orderNumber`, `PATCH /:id/status`, `POST /:id/share` | ✔ |
| `/order-items` | `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `GET /order/:orderId` | ✔ |
| `/order-returns` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `PATCH /:id/status`, `GET /returned-quantities/:orderId`, `GET /customer/:customerId` | ✔ |
| `/estimates` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `GET /number/:estimateNumber`, `POST /:id/duplicate`, `POST /:id/share`, `POST /:id/convert` | ✔ S |
| `/payments` | `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `GET /order/:orderId`, `GET /vouchers`, `POST /vouchers`, `GET /vouchers/:id`, `GET /outstanding`, `GET /party-statement`, `POST /transfers`, `POST /:id/reverse` | ✔ |
| `/expenses` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `GET /summary`, `POST /run-recurring` | ✔ S |
| `/ledger-accounts` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `GET /tree`, `GET /trial-balance`, `GET /profit-loss`, `GET /:id/statement`, `POST /seed-defaults` | ✔ S |
| `/journal-entries` | `POST /`, `GET /`, `GET /:id`, `GET /day-book-summary`, `POST /:id/reverse`, `POST /backfill` | ✔ S |
| `/financial-years` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `PATCH /:id/closed` | ✔ S |
| `/stores` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `GET /my-store` | ✔ (`my-store` skips the plan gate) |
| `/staff` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `GET /count`, `GET /store/:storeCode`, `GET /user/:userId` | ✔ |
| `/notifications` | `GET /`, `GET /unread-count`, `POST /mark-read`, `DELETE /:id` | ✔ |
| `/contact-messages` | `GET /`, `GET /:id`, `DELETE /:id` | ✔ |
| | `POST /public` | public |
| `/subscribers` | `GET /`, `DELETE /:id` | ✔ |
| | `POST /public` | public |
| `/email-templates` | `GET /`, `GET /:key`, `PUT /:key`, `DELETE /:key` | ✔ |
| `/settings` | `GET /`, `PUT /` | ✔ |
| `/dashboard` | `GET /summary` | ✔ |
| `/public` | `GET /estimates/:token`, `GET /orders/:token` | public, **mounted before the clientId gate** |
| *(root)* | `GET /health/live`, `GET /health/ready` | public, before the gate |
| *(root)* | `GET /api`, `GET /swagger.json` | public, `ENABLE_API_DOCS` only |

---

## 7. Checklist for a new module

- [ ] DTO, model, params, enum and validator added under `packages/types/src/**` and exported from `src/index.ts`; `npm run build:types` run.
- [ ] Repository interface + implementation, with an exported `select` projection and a `SORTABLE_COLUMNS` allow-list.
- [ ] Service interface + implementation; multi-table writes inside `unitOfWork.transaction()`.
- [ ] Controller with arrow-function members in the order create → getAll → getById → update → delete.
- [ ] Route file with the middleware chain in the right order and Swagger JSDoc that lists only emitted status codes.
- [ ] Router mounted in `src/routes/index.routes.ts`.
- [ ] `TYPES` symbols added; bindings added to `ioc.config.ts`.
- [ ] `UnitOfWork` and `UnitOfService` extended.
- [ ] Prisma schema changed → `npx prisma migrate dev` → `npx prisma generate`.
- [ ] `npm run typecheck` clean; `npm run lint` at zero errors.
- [ ] Any new environment key added to **both** `apps/api/.env.example` and `src/config/env.ts`.
- [ ] No `console.log` on a request path — use `logger.*` with a context object.
