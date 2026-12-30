# Frontend Development Standards — `@pms/web`

Next.js 14 (App Router) + TypeScript + Tailwind + shadcn/ui + TanStack Query + InversifyJS. Every rule below is taken from existing code.

---

## 1. Page & Layout Pattern

### 1.1 Route structure

| Segment | Purpose | Layout | Protection |
|---|---|---|---|
| `app/(auth)/` | login, sign-up, recover-password, reset-password, verify-email | own layout, no admin chrome | public |
| `app/(pages)/` | about, contact-us, pricing, privacy-policy, refund-policy, terms-and-conditions, tools/gst-calculator, tools/invoice-generator | marketing shell | public |
| `app/admin/` | the back office (30+ routes) | `admin/layout.tsx` | `middleware.ts` → ADMIN / SUPER_ADMIN / STAFF |
| `app/superadmin/` | stores, users | root layout | `middleware.ts` → SUPER_ADMIN |
| `app/share/` | `estimate/[token]`, `order/[token]` | minimal | public, token-addressed |
| `app/api/` | `auth/[...nextauth]`, `blob/{upload,list,delete,logo,view}` | — | `getServerSession` wherever a server secret is touched |
| `app/access-denied/`, `app/offline/` | system pages | root | — |

`trailingSlash: true` in `next.config.mjs` — that is why sidebar URLs end in `/`.

### 1.2 The four-file page pattern

Every admin list route is built the same way:

```
app/admin/<entity>/page.tsx                         Server Component: metadata + one wrapper
components/features/<entity>/listing-wrapper.tsx    'use client' seam (Suspense / query params)
components/features/<entity>/index.tsx              the listing: state, filters, paging, views, dialogs
components/features/<entity>/columns.tsx            useXColumns(...) → ColumnDef[]
components/features/<entity>/filter.tsx             filter UI + DEFAULT_X_FILTER + value type
components/features/<entity>/add-edit/index.tsx     Manage<Entity> dialog — Add / View / Edit
components/features/<entity>/add-edit/view.tsx      read-only body
```

```tsx
// app/admin/categories/page.tsx — the whole file
import CategoryListingWrapper from '@/components/features/categories/listing-wrapper';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = { title: `Category List- ${config.appName}` };

export default function CategoriesPage() {
  return <div><CategoryListingWrapper /></div>;
}
```

**Rule: a `page.tsx` contains no logic, no data fetching and no state.**

### 1.3 Admin shell

```tsx
// app/admin/layout.tsx
<SidebarProvider>
  <AppSidebar />                 {/* role-filtered, driven by src/data/sidebarMenu.tsx */}
  <SidebarInset>
    <HeaderDashboard />
    <div className="p-2"><PlanCountdownBanner /><PlanExpiredDialog /></div>
    <div className="flex-1 p-3 sm:p-4 lg:p-6">{children}</div>
  </SidebarInset>
</SidebarProvider>
```

### 1.4 Error and loading states

| Concern | File / mechanism |
|---|---|
| Route error boundary | `app/error.tsx`, `app/global-error.tsx` |
| 404 | `app/not-found.tsx`; `middleware.ts` rewrites a bare `/access-denied` visit to `/page-not-found` |
| Table loading | `CustomDataTable` renders 5 `Skeleton` rows on `isLoading` |
| Card / grid loading | `Skeleton` blocks inside each feature listing |
| Section skeletons | `components/skelton/*` |
| Route progress | `nextjs-toploader` |
| Mutation failure | `toast({ variant: 'destructive' })` + `ErrorHandlerService.getErrorMessage(response)` |
| Plan expiry | `HttpService` dispatches `pms:plan-expired`; `PlanExpiredDialog` listens globally |

---

## 2. Component Pattern

### 2.1 Where components live

| Folder | Contents |
|---|---|
| `components/ui/` | **shadcn/ui primitives — 39 files.** Generated, Radix-backed. Do not hand-edit beyond token changes. |
| `components/common/` | Project-wide building blocks that are not shadcn: `ListPageHeader`, `ListPagination`, `ListToolbar`, `ConfirmBox`, `AlertBox`, `FileUpload`, `SelectSearch`, `SelectSearchMulti`, `MasterEntrySelect`, `StatusSwitch`, `StatusBadge`, `DateRangePicker`, `CurrencyInput`, `PriceInput`, `CharCounter`, `OptionalSection`, `RecordTimestamps`, `DetailDocument`, `FormSection`, `ViewSwitch`, `PlanGuard`, `Loader`, `Logo`, … |
| `components/features/<entity>/` | Everything specific to one module |
| `components/Table/` | `CustomDataTable`, column header, pagination, view options, global filter |
| `components/Header/`, `components/layout/`, `components/footer/` | Shell chrome |
| `components/admin/`, `components/admin-home/` | Dashboard surfaces |
| `components/home/`, `components/tools/`, `components/storefront/` | Marketing + public tools |
| `components/skelton/` | Loading skeletons |

### 2.2 Conventions

| Topic | Rule |
|---|---|
| Client boundary | `'use client'` on anything with state, effects or handlers; `page.tsx` stays a Server Component |
| Props | A named `interface <Component>Props` directly above the component; no inline prop objects |
| Types | Import DTOs/models/enums from `@pms/types`; the only local type exception is `src/types/dropdown-basic.dto.ts` |
| Enums | Compare against the **runtime** enum (`StatusValues.Published`, `Roles.ADMIN`), never a string literal |
| Styling | Tailwind utilities + theme tokens; `cn()` from `lib/utils.ts` to merge classes |
| Colour | Theme tokens (`bg-muted/40`, `text-destructive`); no hard-coded hex |
| Layout | Section splits are flex rows with `/12`-style widths — **not** arbitrary grid templates such as `grid-cols-[minmax(...)]` |
| Icons | `lucide-react` |
| Links in buttons | `<Button asChild><Link …/></Button>` |
| Copy | Long-form copy lives in `src/data/*.config.ts`, not inline in JSX |
| Toasts | `toast()` from `@/components/ui/use-toast`; `sonner` is available for the newer surfaces |
| Responsive | Mobile-first: base classes, then `sm:`/`md:`/`lg:` |
| Redux | `useAppDispatch`/`useAppSelector` from `src/lib/hooks.ts`. **ESLint forbids raw `useSelector`/`useDispatch`.** |

---

## 3. API Service Pattern

### 3.1 The layers

```
Component / hook
   → useXService hook            (React Query — caching, invalidation)
      → unitOfService.XService   (Inversify singleton aggregate)
         → XService              (endpoint paths + typed generics)
            → HttpService.call() (axios instance: headers, interceptors)
               → API
```

### 3.2 `HttpService` (`src/services/HttpService.ts`)

| Responsibility | Implementation |
|---|---|
| Base URL | `config.apiBaseUrl` (`NEXT_PUBLIC_API_BASE_URL`, trailing slash stripped) |
| Shared secret | `clientId` header on every instance |
| Bearer token | A **request** interceptor reads `localStorage['at']` per request, so a cached instance always sends the current token |
| Instance caching | One axios instance per content type, held in a `Map` — not a new instance per call |
| `validateStatus` | `status < 500`, so 4xx arrive as normal responses, not thrown errors |
| Media normalisation | A response interceptor walks the body (max depth 8) and rewrites `images`, `image`, `imageUrl`, `profileImageUrl`, `storeLogo`, `logoUrl`, `thumbnailUrl` through `mediaUrl()` |
| 401 handling | Sets `_retry`, calls `getSession()` to force NextAuth's `jwt` callback to refresh, stores the new token, retries **once**. On `RefreshAccessTokenError` it clears `at` and calls `signOut({ callbackUrl: '/' })`. |
| 402 handling | On `errorCode === 'PLAN_EXPIRED'` dispatches `window` event `pms:plan-expired` |
| 403 handling | Deliberately **not** a blanket redirect — a 403 is returned to the caller, because "no store assigned" is also a 403 |
| `externalCall()` | Same base URL and `clientId`, **no** bearer and **no** 401 interceptor — for signup/login/refresh, where a 401 is a real answer |

### 3.3 A service file (`src/services/CategoryService.ts`)

```ts
@injectable()
export default class CategoryService implements ICategoryService {
  private readonly httpService: IHttpService;
  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  create(model: CategoryModel): Promise<AxiosResponse<Response<CategoryResponseDto>>> {
    return this.httpService.call()
      .post<CategoryResponseDto, AxiosResponse<Response<CategoryResponseDto>>>('/categories', model);
  }

  getAll(params?: CategoryFilterParams): Promise<AxiosResponse<Response<ListResponseDto<CategoryResponseDto>>>> {
    return this.httpService.call()
      .get<ListResponseDto<CategoryResponseDto>, AxiosResponse<Response<ListResponseDto<CategoryResponseDto>>>>('/categories', { params });
  }

  getById(id: number | string) { /* GET /categories/:id */ }
  update(id: number | string, model: Partial<CategoryModel>) { /* PUT /categories/:id */ }
  delete(id: number | string) { /* DELETE /categories/:id */ }
}
```

**Rules**
1. One service per API resource, `@injectable()`, implementing its `I*Service` interface.
2. The return type is always `Promise<AxiosResponse<CustomResponse<T>>>` — the envelope is preserved all the way to the component.
3. Query parameters go through axios `{ params }`; no manual string building.
4. **Components and hooks never import axios directly.** A raw axios call outside `HttpService` is a defect.
5. Register in `config/types.ts` + `config/ioc.ts` and expose on `UnitOfService`.

### 3.4 Standard operation shapes

| Operation | Method | Shape |
|---|---|---|
| Fetch list | `getAll(params?: XFilterParams)` | `GET /xs` → `ListResponseDto<XDto>` |
| Public list | `getAllPublic(params?)` | `GET /xs/public` |
| Fetch by id | `getById(id)` | `GET /xs/:id` |
| Create | `create(model: XModel)` | `POST /xs` → 201 |
| Update | `update(id, model: Partial<XModel>)` | `PUT /xs/:id` → 200 |
| Delete | `delete(id)` | `DELETE /xs/:id` → 200 |
| Search | the `search` field on the filter params — **not** a separate endpoint | |
| Status change | `updateStatus(id, status)` | `PATCH /xs/:id/status` |
| File upload | **Not through `HttpService`.** `lib/blob-upload.ts` posts a `FormData` to the Next.js route handler `/api/blob/upload`, which checks `getServerSession` and writes to Vercel Blob | |

---

## 4. Custom Hooks for API Fetching

TanStack Query v5 is the data-fetching layer. One hook module per service: `src/hooks/service-hooks/use<Entity>Service.ts` (30 modules).

### 4.1 Query keys

**Convention: `['<ServiceName>.<method>', ...args]`.**

```ts
queryKey: ['CategoryService.getAll', params]
queryKey: ['CategoryService.getById', id]
queryKey: ['CategoryService.getAllPublic', params]
```

The filter/pagination object is part of the key, so every distinct page/filter combination is cached separately.

### 4.2 Query and mutation shape

```ts
const useGetAllCategories = (params?: CategoryFilterParams, enabled: boolean = true) => {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  return useQuery({
    queryKey: ['CategoryService.getAll', params],
    queryFn: () => unitOfService.CategoryService.getAll(params),
    enabled,
  });
};

const useGetCategoryById = (id: number | string, enabled: boolean = true) =>
  useQuery({
    queryKey: ['CategoryService.getById', id],
    queryFn: () => unitOfService.CategoryService.getById(id),
    enabled: enabled && !!id,          // never fire with a falsy id
  });

const useCreateCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (model: CategoryModel) => unitOfService.CategoryService.create(model),
    onSettled: (response) => {
      if (response && response.status === 201) {
        queryClient.invalidateQueries({ queryKey: ['CategoryService.getAll'] });
      }
    },
    onError: (error) => error,
  });
};
```

### 4.3 Rules

| Topic | Rule |
|---|---|
| Separation | A **service** knows the URL and the types. A **hook** knows the cache key and the invalidation. Neither does the other's job. |
| Invalidation | In `onSettled`, gated on the **HTTP status** (201 create, 200 update/delete). A known bug class here: the delete hook once keyed off `204`, which the API never returns at the transport level, so the list never refreshed. |
| Invalidation target | Invalidate the `getAll` key prefix; React Query matches by prefix, so every page/filter variant is refreshed. |
| Conditional fetch | Use `enabled`, never an `if` around the hook — hooks must not be conditional. |
| Optimistic updates | **Not used anywhere.** Lists refetch after invalidation. |
| Request cancellation | Not wired; no `AbortSignal` is threaded into axios. |
| Client defaults | `staleTime: 60_000`, `refetchOnWindowFocus: false` (`app/ReactQueryProvider.tsx`) — window-focus refetching hammered the API without changing what the user saw. |
| Pagination | Server-side. The `params` object carrying `page`/`recordPerPage` is part of the key; no `useInfiniteQuery`. |
| Errors | `onError: (error) => error`; display is the component's job, via `ErrorHandlerService` + toast. |

### 4.4 Non-service hooks

`use-custom-table`, `use-tanstack-table-pagination`, `use-tanstack-table-sorting`, `use-pagination`, `use-filter-hook`, `use-modal-show-hide`, `use-unsaved-changes-warning`, `use-breadcrumbs`, `use-logout`, `use-mobile`, `use-local-storage`, `useGetCurrentUser`, `usePlanStatus`, `useProductPricing`, `use-tax-options`, `use-role-base-redirection`, `use-select-month`, `use-dashboard-variant`.

---

## 5. Complete Data-Fetching Flow

```mermaid
sequenceDiagram
    autonumber
    participant P as app/admin/categories/page.tsx<br/>(Server Component)
    participant W as CategoryListingWrapper
    participant C as features/categories/index.tsx<br/>('use client')
    participant H as useGetAllCategories<br/>(TanStack Query)
    participant U as UnitOfService<br/>(Inversify)
    participant S as CategoryService
    participant X as HttpService (axios)
    participant MW as API middleware pipeline
    participant CT as CategoryController
    participant SV as CategoryService (API)
    participant R as CategoryRepository
    participant DB as PostgreSQL

    P->>W: render
    W->>C: render
    C->>C: build params {search,status,page,recordPerPage,sortBy,sortDirection}
    C->>H: useGetAllCategories(params)
    H->>H: cache lookup ['CategoryService.getAll', params]
    alt cache hit and fresh (staleTime 60s)
        H-->>C: cached ListResponseDto
    else miss or stale
        H->>U: unitOfService.CategoryService.getAll(params)
        U->>S: getAll(params)
        S->>X: call().get('/categories', { params })
        X->>X: request interceptor → Authorization: Bearer localStorage['at']
        X->>MW: GET /categories?… (clientId header)
        MW->>MW: requestContext → helmet → CORS → rateLimit → clientId gate
        MW->>MW: authenticateToken → session check → plan gate
        MW->>MW: authorization([roles]) → storeRequiredMiddleware
        MW->>CT: categoryController.getAll
        CT->>CT: storeCode from req.user (never the query)
        CT->>SV: unitOfService.Category.getAll(filters)
        SV->>R: unitOfWork.Category.findAll(filters, page, limit, sortBy, sortOrder)
        R->>DB: Promise.all([findMany(select), count])
        DB-->>R: rows + total
        R-->>SV: { totalRecord, data }
        SV-->>CT: ListResponseDto
        CT-->>MW: 200 { success, message, data }
        MW-->>X: + x-request-id
        X->>X: response interceptor → normalizeMediaFields()
        alt 401
            X->>X: getSession() → refresh → retry once
        else 402 PLAN_EXPIRED
            X->>X: dispatch 'pms:plan-expired'
        end
        X-->>S: AxiosResponse
        S-->>U: AxiosResponse
        U-->>H: AxiosResponse
        H->>H: store under the query key
        H-->>C: { data, isLoading, isError }
    end
    C->>C: useCustomDataTable({ manualPagination, manualSorting, pageCount })
    C-->>P: CustomDataTable / card grid + ListPagination
```

---

## 6. Table Component Pattern

### 6.1 The pieces

| File | Role |
|---|---|
| `hooks/use-custom-table.ts` | Wraps `useReactTable`; accepts `manualFiltering`, `manualPagination`, `manualSorting`, `pageCount`, `pagination`, `sorting`, and the change handlers |
| `components/Table/data-table.tsx` | `CustomDataTable` — renders header/body, 5-row skeleton while loading, configurable `emptyMessage`, `flush` variant for tables inside a card, per-column `meta.thClassName` / `meta.tdClassName` |
| `components/Table/data-table-column-header.tsx` | Sortable header with direction indicator |
| `components/Table/data-table-pagination.tsx` | Table-local pager |
| `components/Table/data-table-view-options.tsx` | Column visibility menu |
| `components/Table/global-data-table-filter.tsx` | Client-side global filter |
| `components/common/list-pagination/` | The **list-level** pager actually used by feature listings: first/prev/next/last, `1 … 4 5 [6] 7 8 … 20` windowing, page-size select |
| `components/common/list-page-header/`, `list-toolbar/`, `view-switch/` | Title+action bar, filter toolbar, grid/table toggle |

### 6.2 Column definitions

```ts
// features/categories/columns.tsx
export function useCategoryColumns(
  parentNames: Map<number, string>,
  onEdit: (id: number) => void,
  onDelete: (id: number) => void,
  onView: (id: number) => void,
): ColumnDef<CategoryResponseDto>[] { … }
```

**Convention:** a hook named `use<Entity>Columns(...)` returning `ColumnDef<Dto>[]`, taking the row-action callbacks as arguments so the listing owns the dialog state.

### 6.3 Implementation status

| Capability | Status | Evidence |
|---|---|---|
| Server-side pagination | **Implemented** | `manualPagination: true`, `pageCount` computed from `totalRecord` |
| Server-side sorting | **Implemented** | `manualSorting: true`; `sortBy`/`sortDirection` in the params |
| Server-side search/filter | **Implemented** | `manualFiltering: true`; `search` + entity filters |
| Client-side pagination/sorting | **Implemented** (available) | `getPaginationRowModel`, `getSortedRowModel`, `getFilteredRowModel` wired in `use-custom-table` for non-manual tables |
| Row actions | **Implemented** | Edit / View / Delete via `useModalShowHide` + `ConfirmBox` |
| Loading skeletons | **Implemented** | 5 skeleton rows |
| Empty state | **Implemented** | `emptyMessage` prop, default `No results.` |
| Column visibility | **Implemented** | `data-table-view-options.tsx` |
| Grid ⇄ table view switch | **Implemented** | `ListView` + `components/common/view-switch` |
| URL state synchronisation | **Partially implemented** | Listings **read** initial filter/page/pageSize from `useSearchParams`; they do not consistently write changes back to the URL |
| Bulk selection | **Not implemented** | No selection column anywhere |
| Export (CSV/Excel) | **Not implemented** for lists. Document-level PDF export exists via `jspdf` + `html2canvas` |

### 6.4 Rules

1. Paging/sorting/filtering state lives in the **listing component**, not in the table.
2. Any change to what is being listed resets `page` to 1 — otherwise a narrower result set strands the user on an empty page.
3. The table is told `manual*: true` and simply renders the page it is handed.
4. Always pass `pageCount: Math.max(1, Math.ceil(total / Math.max(pageSize, 1)))`.
5. Grid and table views share **one** column/action definition.

---

## 7. Form Component Pattern

### 7.1 Stack

| Concern | Choice |
|---|---|
| Form state | React Hook Form 7.52 |
| Validation | Zod schema from `@pms/types` — the **flat** `<entity>Fields` export |
| Resolver | **`@/lib/zod-resolver`**, not `@hookform/resolvers/zod` |
| Fields | `components/ui/form.tsx` (`Form`, `FormField`, `FormItem`, `FormLabel`, `FormControl`, `FormMessage`) |
| Container | `components/ui/dialog.tsx` |
| Feedback | `toast()` |

> **Why the custom resolver:** `@hookform/resolvers@3.x` ships a Zod-v3-era `zodResolver` that detects validation errors with `err.errors != null`. Zod v4 renamed that to `.issues`, so the stock resolver rethrows — producing an unhandled `ZodError` and a form that silently refuses to submit with no field messages. `lib/zod-resolver.ts` uses `safeParseAsync` and reads `.issues`. **Always import `zodResolver` from `@/lib/zod-resolver`.**

### 7.2 One dialog for Add, View and Edit

```tsx
interface ManageCategoryProps {
  id?: number;                      // absent → create
  isOpen: boolean;
  mode?: 'view' | 'edit';           // 'view' → read-only body
  parentName?: string;
  onClose: (refresh: boolean) => void;
}
```

```tsx
const form = useForm<CategoryModel>({
  resolver: zodResolver(categoryFields),     // the FLAT schema
  defaultValues: { name: '', description: '', images: [], parentId: null, status: StatusValues.Published, displayOrder: undefined },
});
```

### 7.3 Load-once latch

```tsx
const filledRef = useRef(false);
useEffect(() => {
  if (!filledRef.current && getCategoryResponse.status === 'success' && getCategoryResponse.data?.data.data) {
    filledRef.current = true;
    fillCategoryDetails(getCategoryResponse.data.data.data);
  }
}, [getCategoryResponse.status, getCategoryResponse.data?.data?.data]);
```

Without the latch a refetch produces a new response object, the effect re-runs, and whatever the user has typed is overwritten.

### 7.4 Submission

```tsx
const save = async (model: CategoryModel) => {
  let response;
  try {
    response = isEdit ? await updateCategory.mutateAsync({ id: id!, model })
                      : await createCategory.mutateAsync(model);
  } catch {
    toast({ variant: 'destructive', title: 'Could not save',
            description: <span>Could not reach the server. Please try again.</span> });
    return;
  }

  if (response && (response.status === 200 || response.status === 201) && response.data.data) {
    toast({ variant: 'success', title: `"${response.data.data.name}" ${isEdit ? 'updated' : 'created'}` });
    reset(model);            // clears isDirty so the unsaved-changes guard stops firing
    onClose(true);           // true → parent refreshes
  } else {
    const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
    toast({ variant: 'destructive', title: 'Could not save', description: <span>{error}</span> });
  }
};
```

Two distinct failures are handled separately: a **transport** failure (`catch` — the API is unreachable, since `validateStatus` only rejects ≥ 500) and a **business** failure (a non-2xx body, whose message is surfaced verbatim through `ErrorHandlerService`).

### 7.5 Unsaved-changes protection

```tsx
const isSaving = createCategory.isPending || updateCategory.isPending;
useUnsavedChangesWarning(editing && isDirty && !isSaving);
```

Escape and the dialog's X run through a dirty check that opens a `ConfirmBox`; **clicking outside does nothing**, so a stray click cannot discard edits.

### 7.6 Hidden-field error disclosure

```tsx
const submit = form.handleSubmit(
  (model) => save(model),
  (errors) => {
    if (errors.images || errors.displayOrder || errors.description || errors.parentId) setOptionalOpen(true);
  }
);
```

If a field behind an `OptionalSection` disclosure blocks the save, the section is unfolded so the message is visible instead of the form refusing silently.

### 7.7 Building a new form — checklist

- [ ] Add `<entity>Fields` (flat) + `<entity>Validator` / `update<Entity>Validator` (wrapped) to `packages/types/src/validator`; export from `src/index.ts`; `npm run build:types`.
- [ ] `Manage<Entity>` in `components/features/<entity>/add-edit/index.tsx` with the `{ id?, isOpen, mode, onClose }` prop shape.
- [ ] `useForm<EntityModel>({ resolver: zodResolver(entityFields), defaultValues })` — resolver from `@/lib/zod-resolver`.
- [ ] Mutation + query hooks from `hooks/service-hooks/use<Entity>Service.ts`.
- [ ] `filledRef` latch on the edit path.
- [ ] `useUnsavedChangesWarning(editing && isDirty && !isSaving)`.
- [ ] `submitOnCtrlEnter` from `lib/form-shortcuts.ts` for keyboard submit.
- [ ] Toast on both success and failure; failure text from `ErrorHandlerService.getErrorMessage`.
- [ ] `reset(model)` after a successful save, then `onClose(true)`.
- [ ] Shared field components where they exist (`FileUpload`, `SelectSearch`, `StatusSwitch`, `CurrencyInput`, `PriceInput`, `CharCounter`, `MasterEntrySelect`).
- [ ] `npm run lint` at zero errors — ESLint is a build gate (`ignoreDuringBuilds: false`).

---

## 8. Configuration and Environment

- **Read config from `src/config/index.ts`, never `process.env` in a component or service.**
- Only `NEXT_PUBLIC_*` values are safe on the client; Next.js inlines them at build time.
- `NEXTAUTH_SECRET`, `CLOUDINARY_API_SECRET` and `GOOGLE_CLIENT_SECRET` must **never** get the `NEXT_PUBLIC_` prefix and must stay in server-only code.
- Keys read today: `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_APP_DESCRIPTION`, `NEXT_PUBLIC_MAIN_DOMAIN_URL`, `NEXT_PUBLIC_CDN_BASE_URL` (or the legacy `NEXT_PUBLIC_CDN_MAIN_DOMAIN_URL`), `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_API_CLIENT_ID`, `NEXT_PUBLIC_DEFAULT_RECORD_PER_PAGE`, `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`, `NEXT_PUBLIC_GTM_ID`, plus server-side `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.
- Any Next.js route handler under `src/app/api/*` that touches a server secret **must** call `getServerSession(authOptions)` first — the `media/*` (Cloudinary) handlers are the reference implementations. Two unauthenticated image routes were removed for exactly this reason.
