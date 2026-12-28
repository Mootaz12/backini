import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { loadOrCreateIdentity } from '@backup-manager/shared/node';
import { secretsConfig, type SecretsConfig } from '@daemon-config';
import { IDENTITY } from '@clients/constants/clients.constants';
import { ClientsController } from '@clients/controllers/clients.controller';
import { Client } from '@clients/entities/client.entity';
import { ClientToken } from '@clients/entities/client-token.entity';
import { ClientGuard } from '@clients/guards/client.guard';
import { ClientSocketsService } from '@clients/services/client-sockets.service';
import { ClientsService } from '@clients/services/clients.service';
import { EventsModule } from '@events';

@Module({
  imports: [TypeOrmModule.forFeature([Client, ClientToken]), EventsModule],
  controllers: [ClientsController],
  providers: [
    ClientsService,
    ClientSocketsService,
    {
      provide: IDENTITY,
      inject: [secretsConfig.KEY],
      useFactory: ({ identityPath }: SecretsConfig) =>
        loadOrCreateIdentity(identityPath),
    },
    { provide: APP_GUARD, useClass: ClientGuard },
  ],
  exports: [ClientsService],
})
export class ClientsModule {}
