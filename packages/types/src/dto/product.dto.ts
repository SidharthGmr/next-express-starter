import { Status } from "../enum/status.enum";
import { BasicDto } from "./list-response.dto";

export interface ProductResponseDto {
  id: number;
  parentId: number | null;
  name: string;
  slug: string;
  description?: string | null;
  images: string[];
  category?: BasicDto | null;
  brandName?: BasicDto | null;
  status: Status;
  displayOrder?: number | null;
  createdById: string;
  updatedById?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string | null;
}

/**
 * A single product with its relations resolved.
 *
 * Same shape as a list row - the fields are only narrowed from optional to required, because
 * the detail query always joins them.
 */
export interface ProductDetailResponseDto extends ProductResponseDto {
  category: BasicDto;
  brandName: BasicDto | null;
}
