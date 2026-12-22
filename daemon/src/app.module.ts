import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  appConfig,
  AppDataSource,
  secretsConfig,
  validateEnv,
} from '@daemon-config';
import { DatabasesModule } from '@databases';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      load: [appConfig, secretsConfig],
      validate: validateEnv,
    }),
    TypeOrmModule.forRoot({ ...AppDataSource.options, autoLoadEntities: true }),
    DatabasesModule,
  ],
})
export class AppModule {}
