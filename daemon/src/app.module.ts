import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  appConfig,
  AppDataSource,
  secretsConfig,
  storageConfig,
  toolsConfig,
  validateEnv,
} from '@daemon-config';
import { BackupsModule } from '@backups';
import { DatabasesModule } from '@databases';
import { HealthChecksModule } from '@health-checks';
import { SchedulesModule } from '@schedules';
import { TestImagesModule } from '@test-images';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      load: [appConfig, secretsConfig, storageConfig, toolsConfig],
      validate: validateEnv,
    }),
    TypeOrmModule.forRoot({
      ...AppDataSource.options,
      autoLoadEntities: true,
      // Installed, nobody runs them by hand.
      migrationsRun: process.env.NODE_ENV === 'production',
    }),
    ScheduleModule.forRoot(),
    BackupsModule,
    DatabasesModule,
    HealthChecksModule,
    SchedulesModule,
    TestImagesModule,
  ],
})
export class AppModule {}
