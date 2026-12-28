import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiForbiddenResponse } from '@nestjs/swagger';
import { ErrorResponseDto } from '@backup-manager/nest-shared';
import { ADMIN_ONLY, IS_PUBLIC } from '@clients/constants/clients.constants';

export const Public = () => SetMetadata(IS_PUBLIC, true);

export const AdminOnly = () =>
  applyDecorators(
    SetMetadata(ADMIN_ONLY, true),
    ApiForbiddenResponse({
      type: ErrorResponseDto,
      description: 'Not an admin client (E0003).',
    }),
  );
