import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DownloadedImage } from '@containers/entities/downloaded-image.entity';
import { PodmanService } from '@containers/services/podman.service';
import { untilAborted } from '@containers/helpers/until-aborted.helper';
import type { ImageDownload } from '@containers/types/image-download.types';
import type { PodmanImage, LocalImage } from '@containers/types/podman.types';

/** The images that the daemon uses, and which ones it downloaded. */
@Injectable()
export class ImagesService {
  private readonly logger = new Logger(ImagesService.name);

  private readonly downloads = new Map<string, ImageDownload>();

  constructor(
    @InjectRepository(DownloadedImage)
    private readonly repo: Repository<DownloadedImage>,
    private readonly podman: PodmanService,
  ) {}

  /** The first there is, downloaded if needed; says which. */
  async get(names: string[], signal: AbortSignal): Promise<string> {
    signal.throwIfAborted();
    const key = names.join();
    const download = this.downloads.get(key) ?? this.start(names);
    this.downloads.set(key, download);
    download.waiting += 1;
    try {
      return await untilAborted(download.image, signal);
    } finally {
      download.waiting -= 1;
      if (!download.waiting) {
        this.downloads.delete(key);
        download.stop.abort();
      }
    }
  }

  private start(names: string[]): ImageDownload {
    const stop = new AbortController();
    return { image: this.download(names, stop.signal), waiting: 0, stop };
  }

  private async download(
    names: string[],
    signal: AbortSignal,
  ): Promise<string> {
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
