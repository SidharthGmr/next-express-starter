import { z } from "zod";
import { StatusEnum } from "../enum/status.enum";
import { optionalNumberField } from "./fields";

/**
 * `slug` is the stable key other features select by, so it is constrained to a lowercase
 * hyphenated token rather than free text.
 */
export const masterEntryFields = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name is too long"),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(100, "Slug is too long")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens (e.g. size, shoe-size)"),
  // The scope is optional - leaving it empty makes the entry global.
  categoryId: optionalNumberField("Category must be a number").nullable(),
  status: z.nativeEnum(StatusEnum),
  displayOrder: optionalNumberField("Display order must be a number").nullable(),
});

export const masterEntryValidator = z.object({ body: masterEntryFields.partial({ status: true }) });

export const updateMasterEntryValidator = z.object({ body: masterEntryFields.partial() });
