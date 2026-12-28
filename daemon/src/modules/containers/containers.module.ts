import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DownloadedImage } from '@containers/entities/downloaded-image.entity';
import { ImagesService } from '@containers/services/images.service';
import { PodmanService } from '@containers/services/podman.service';

@Module({
  imports: [TypeOrmModule.forFeature([DownloadedImage])],
  providers: [PodmanService, ImagesService],
  exports: [PodmanService, ImagesService],
})
export class ContainersModule {}
