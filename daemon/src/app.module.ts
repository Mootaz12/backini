import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { BackupsModule } from '@backups';
import { ClientsModule } from '@clients';
import { DatabasesModule } from '@databases';
import { HealthChecksModule } from '@health-checks';
import { SchedulesModule } from '@schedules';
import { TestImagesModule } from '@test-images';
import { CoreModule } from './core.module';

@Module({
  imports: [
    CoreModule,
    ScheduleModule.forRoot(),
    BackupsModule,
    ClientsModule,
    DatabasesModule,
    HealthChecksModule,
    SchedulesModule,
    TestImagesModule,
  ],
})
export class AppModule {}
