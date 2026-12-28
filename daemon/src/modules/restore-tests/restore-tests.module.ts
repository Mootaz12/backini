import { Module } from '@nestjs/common';
import { ConnectionsModule } from '@connections';
import { ContainersModule } from '@containers';
import { RestoreTestsService } from '@restore-tests/services/restore-tests.service';

@Module({
  imports: [ConnectionsModule, ContainersModule],
  providers: [RestoreTestsService],
  exports: [RestoreTestsService],
})
export class RestoreTestsModule {}
