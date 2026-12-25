import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConnectionsService } from '@connections';
import { DownloadedImage } from '@restore-tests/entities/downloaded-image.entity';
import { PodmanService } from '@restore-tests/services/podman.service';
import type {
  PodmanImage,
  LocalImage,
} from '@restore-tests/types/podman.types';

/** The images of the test servers, and which ones are the daemon's. */
@Injectable()
export class ImagesService {
  private readonly logger = new Logger(ImagesService.name);

  constructor(
    @InjectRepository(DownloadedImage)
    private readonly repo: Repository<DownloadedImage>,
    private readonly connections: ConnectionsService,
    private readonly podman: PodmanService,
  ) {}

  /** The first there is, downloaded if needed; says which. */
  async get(names: string[], signal: AbortSignal): Promise<string> {
    const { name, isDownloaded } = await this.podman.pull(names, signal);
    if (isDownloaded) await this.record(name);
    return name;
  }

  /** Throws PodmanUnavailableException. */
  async findAll(): Promise<LocalImage[]> {
    const repositories = this.connections.testImageRepositories();
    // First: what is downloaded meanwhile is not in the list yet.
    const records = await this.repo.find();
    const images = await this.podman.findImages(repositories);
    const downloaded = await this.forgetRemoved(records, images);
    const found = await Promise.all(
      images.map(async ({ Id, RepoTags, Size }) => {
        const containers = await this.podman.findContainers(Id);
        return (RepoTags ?? [])
          .filter((tag) =>
            repositories.some((repository) => tag.startsWith(`${repository}:`)),
          )
          .map((name) => ({
            name,
            sizeBytes: Size,
            downloadedAt:
              downloaded.find(
                (image) => image.name === name && image.imageId === Id,
              )?.createdAt ?? null,
            containers,
          }));
      }),
    );
    return found.flat();
  }

  /** If it comes back, someone else downloaded it. */
  private async forgetRemoved(
    records: DownloadedImage[],
    images: PodmanImage[],
  ): Promise<DownloadedImage[]> {
    const isThere = ({ name, imageId }: DownloadedImage) =>
      images.some(
        ({ Id, RepoTags }) => Id === imageId && RepoTags?.includes(name),
      );
    await this.repo.remove(records.filter((record) => !isThere(record)));
    return records.filter(isThere);
  }

  /** A test never fails because of it. */
  private async record(name: string): Promise<void> {
    try {
      const { Id: imageId } = await this.podman.findImage(name);
      await this.repo.delete({ name });
      await this.repo.insert({ name, imageId });
    } catch (error) {
      this.logger.error(`Download of ${name} not recorded`, error);
    }
  }
}
