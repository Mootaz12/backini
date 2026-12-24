import { Injectable } from '@nestjs/common';
import { TestImageStatus } from '@backup-manager/shared';
import { BackupsService } from '@backups';
import { DatabasesService } from '@databases';
import { ImagesService, type LocalImage } from '@restore-tests';
import { TestImageDto } from '@test-images/dto/test-image.dto';

/** Tells which images of the restore tests can be removed. */
@Injectable()
export class TestImagesService {
  constructor(
    private readonly images: ImagesService,
    private readonly backups: BackupsService,
    private readonly databases: DatabasesService,
  ) {}

  /** Throws DockerUnavailableException. */
  async findAll(): Promise<TestImageDto[]> {
    const [images, imagesOf, databases] = await Promise.all([
      this.images.findAll(),
      this.backups.findTestImages(),
      this.databases.findAll(),
    ]);
    const tested = databases.filter(({ testRestore }) => testRestore);
    return images
      .map((image) => {
        const names = tested
          .filter(({ id }) => imagesOf.get(id)?.includes(image.name))
          .map(({ name }) => name);
        return new TestImageDto(image, names, this.toStatus(image, names));
      })
      .sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { numeric: true }),
      );
  }

  private toStatus(
    { containers, downloadedAt }: LocalImage,
    databases: string[],
  ): TestImageStatus {
    if (containers.length) return TestImageStatus.InUse;
    if (!downloadedAt) return TestImageStatus.NotOurs;
    return databases.length ? TestImageStatus.Needed : TestImageStatus.Safe;
  }
}
