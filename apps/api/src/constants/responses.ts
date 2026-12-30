import { CustomResponse, PlainDto } from '@pms/types';

/**
 * `createdById` / `updatedById` / `deletedById` are required FKs, so a token carrying no
 * userId cannot write. That is a malformed token rather than a bad request, hence 401.
 */
export const MISSING_USER_ID: CustomResponse<PlainDto> = {
  success: false,
  message: 'User not identified on the request token.',
};
