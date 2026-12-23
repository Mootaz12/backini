import { ApiProperty } from '@nestjs/swagger';
import { AbstractDto } from '@backup-manager/nest-shared';
import type { HealthCheck } from '@health-checks/entities/health-check.entity';

export class HealthCheckDto extends AbstractDto {
  @ApiProperty({ format: 'uuid' })
  databaseId: string;

  @ApiProperty({ description: 'The daemon could log in.' })
  isUp: boolean;

  @ApiProperty({ type: Number, nullable: true, example: 42 })
  durationMs: number | null;

  @ApiProperty({ type: String, nullable: true, description: 'Why it is down.' })
  error: string | null;

  constructor(check: HealthCheck) {
    super(check);
    this.databaseId = check.databaseId;
    this.isUp = check.isUp;
    this.durationMs = check.durationMs;
    this.error = check.error;
  }
}
