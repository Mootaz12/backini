import {
  IsBooleanString,
  IsInt,
  IsIP,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { createEnvValidator } from '@backup-manager/nest-shared';

class DaemonEnvironment {
  @IsOptional() @IsInt() @Min(1) @Max(65535) PORT?: number;
  @IsOptional() @IsIP() LISTEN_ADDRESS?: string;
  @IsOptional() @IsString() DB_PATH?: string;
  @IsOptional() @IsBooleanString() DB_LOGGING?: string;
  @IsOptional() @IsString() @IsNotEmpty() BACKUPS_DIR?: string;
  @IsOptional() @IsString() @IsNotEmpty() TOOLS_DIR?: string;
}

export const validateEnv = createEnvValidator(DaemonEnvironment);
