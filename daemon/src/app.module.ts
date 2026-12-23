import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  appConfig,
  AppDataSource,
  secretsConfig,
  validateEnv,
} from '@daemon-config';
import { DatabasesModule } from '@databases';
import { HealthChecksModule } from '@health-checks';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      load: [appConfig, secretsConfig],
      validate: validateEnv,
    }),
    TypeOrmModule.forRoot({ ...AppDataSource.options, autoLoadEntities: true }),
    ScheduleModule.forRoot(),
    DatabasesModule,
    HealthChecksModule,
  ],
})
export class AppModule {}
