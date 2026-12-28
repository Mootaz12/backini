import { Module } from '@nestjs/common';
import { BackupsModule } from '@backups';
import { DatabasesModule } from '@databases';
import { ConnectionsModule } from '@connections';
import { ContainersModule } from '@containers';
import { TestImagesController } from '@test-images/controllers/test-images.controller';
import { TestImagesService } from '@test-images/services/test-images.service';

@Module({
  imports: [
    BackupsModule,
    ConnectionsModule,
    ContainersModule,
    DatabasesModule,
  ],
  controllers: [TestImagesController],
  providers: [TestImagesService],
})
export class TestImagesModule {}
