import { Module } from '@nestjs/common';
import { ClientsModule } from '@clients';
import { CoreModule } from './core.module';

/** What `daemon token <name>` needs. */
@Module({ imports: [CoreModule, ClientsModule] })
export class TokenModule {}
