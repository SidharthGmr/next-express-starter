import { z } from "zod";

export const productFields = z.object({
  name: z.string().min(1, "Product name is required"),
  parentId: z.number().int().positive("Parent ID is required").nullable().optional(),
  categoryId: z.number().positive("Category is required"),
  brandNameId: z.number().int().positive("Select a brand or leave it empty").nullable().optional(),
  slug: z.string().min(1, "Slug is required"),
  description: z.string().nullable().optional(),
  images: z.array(z.string()).min(1, "Add at least one product image"),
  status: z.string().optional(),
  displayOrder: z.number().nullable().optional(),
});

/** What the create-product form binds to. */
export const productFormFields = productFields;

export const updateProductFields = productFields.partial();

// Express `validate(schema)` middleware parses `{ body, query, params }`.
export const CreateProductValidator = z.object({ body: productFields });
export const updateProductSchema = z.object({ body: updateProductFields });
