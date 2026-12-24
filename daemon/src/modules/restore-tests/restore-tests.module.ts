import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConnectionsModule } from '@connections';
import { DownloadedImage } from '@restore-tests/entities/downloaded-image.entity';
import { DockerService } from '@restore-tests/services/docker.service';
import { ImagesService } from '@restore-tests/services/images.service';
import { RestoreTestsService } from '@restore-tests/services/restore-tests.service';

@Module({
  imports: [TypeOrmModule.forFeature([DownloadedImage]), ConnectionsModule],
  providers: [DockerService, ImagesService, RestoreTestsService],
  exports: [ImagesService, RestoreTestsService],
})
export class RestoreTestsModule {}
