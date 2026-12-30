import { Status } from "../enum/status.enum";

export interface ProductModel {
  name: string;
  parentId?: number | null;
  categoryId: number;
  brandNameId?: number | null;
  slug: string;
  description?: string | null;
  images?: string[];
  status?: Status;
  displayOrder?: number | null;
}

/** What the admin product form posts. */
export type CreateProductModel = ProductModel;

export type UpdateProductModel = Partial<CreateProductModel>;
