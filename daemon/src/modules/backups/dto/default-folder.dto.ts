import { ApiProperty } from '@nestjs/swagger';
import type { DefaultFolderResponse } from '@backup-manager/shared/api';

export class DefaultFolderDto implements DefaultFolderResponse {
  @ApiProperty({ description: 'Its full path, on the computer of the daemon.' })
  folder: string;
}
