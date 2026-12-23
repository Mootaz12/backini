import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DatabasesModule } from '@databases';
import { EventsModule } from '@events';
import { HealthChecksController } from '@health-checks/controllers/health-checks.controller';
import { HealthCheck } from '@health-checks/entities/health-check.entity';
import { HealthChecksService } from '@health-checks/services/health-checks.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([HealthCheck]),
    DatabasesModule,
    EventsModule,
  ],
  controllers: [HealthChecksController],
  providers: [HealthChecksService],
})
export class HealthChecksModule {}
