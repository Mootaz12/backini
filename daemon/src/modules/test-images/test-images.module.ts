import { Module } from '@nestjs/common';
import { BackupsModule } from '@backups';
import { DatabasesModule } from '@databases';
import { RestoreTestsModule } from '@restore-tests';
import { TestImagesController } from '@test-images/controllers/test-images.controller';
import { TestImagesService } from '@test-images/services/test-images.service';

@Module({
  imports: [BackupsModule, DatabasesModule, RestoreTestsModule],
  controllers: [TestImagesController],
  providers: [TestImagesService],
})
export class TestImagesModule {}
