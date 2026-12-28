import { Injectable } from '@nestjs/common';
import { TestImageStatus } from '@backini/shared';
import { BackupsService } from '@backups';
import { ConnectionsService } from '@connections';
import { type DatabaseDto, DatabasesService } from '@databases';
import { ImagesService, type LocalImage } from '@containers';
import { TestImageDto } from '@test-images/dto/test-image.dto';

/** Tells which images of the backups and their tests can be removed. */
@Injectable()
export class TestImagesService {
  constructor(
    private readonly images: ImagesService,
    private readonly connections: ConnectionsService,
    private readonly backups: BackupsService,
    private readonly databases: DatabasesService,
  ) {}

  /** Throws PodmanUnavailableException. */
  async findAll(): Promise<TestImageDto[]> {
    const [images, imagesOf, databases] = await Promise.all([
      this.images.findAll(this.connections.imageRepositories()),
      this.backups.findTestImages(),
      this.databases.findAll(),
    ]);
    const isUsed = (name: string, { id, engine, testRestore }: DatabaseDto) => {
      const tested = testRestore && imagesOf.get(id);
      if (tested) return tested.includes(name);
      // Which version it needs is only known once tested.
      const repository = this.connections.toolRepository(engine);
      return repository !== null && name.startsWith(`${repository}:`);
    };
    return images
      .map((image) => {
        const names = databases
          .filter((database) => isUsed(image.name, database))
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
