import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  appConfig,
  AppDataSource,
  secretsConfig,
  storageConfig,
  toolsConfig,
  validateEnv,
} from '@daemon-config';

/** The settings and the SQLite file. */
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
  ],
})
export class CoreModule {}
