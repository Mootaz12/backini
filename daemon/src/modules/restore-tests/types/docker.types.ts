/** What `docker image inspect` says, in part. */
export interface DockerImage {
  Id: string;
  RepoTags: string[] | null;
  Size: number;
}

export interface LocalImage {
  name: string;
  sizeBytes: number;
  /** Null when the daemon did not download it. */
  downloadedAt: Date | null;
  containers: string[];
}

export interface PulledImage {
  name: string;
  /** False when it was there already. */
  isDownloaded: boolean;
}
