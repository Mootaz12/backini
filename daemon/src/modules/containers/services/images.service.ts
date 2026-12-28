import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DownloadedImage } from '@containers/entities/downloaded-image.entity';
import { PodmanService } from '@containers/services/podman.service';
import type { PodmanImage, LocalImage } from '@containers/types/podman.types';

/** The images that the daemon uses, and which ones it downloaded. */
@Injectable()
export class ImagesService {
  private readonly logger = new Logger(ImagesService.name);

  constructor(
    @InjectRepository(DownloadedImage)
    private readonly repo: Repository<DownloadedImage>,
    private readonly podman: PodmanService,
  ) {}

  /** The first there is, downloaded if needed; says which. */
  async get(names: string[], signal: AbortSignal): Promise<string> {
    const { name, isDownloaded } = await this.podman.pull(names, signal);
    if (isDownloaded) await this.record(name);
    return name;
  }

  /** Of these repositories; throws PodmanUnavailableException. */
  async findAll(repositories: string[]): Promise<LocalImage[]> {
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
