import { ApiProperty } from '@nestjs/swagger';
import { HealthCheckDto } from '@health-checks/dto/health-check.dto';

/** One page of a database's checks, newest first. */
export class HealthChecksPageDto {
  @ApiProperty({ type: HealthCheckDto, isArray: true })
  items: HealthCheckDto[];

  @ApiProperty({ description: 'Checks in the range, on all pages.' })
  total: number;

  constructor(items: HealthCheckDto[], total: number) {
    this.items = items;
    this.total = total;
  }
}
