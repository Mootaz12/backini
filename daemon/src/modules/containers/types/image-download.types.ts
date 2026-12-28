/** One for all who want the same image. */
export interface ImageDownload {
  image: Promise<string>;
  waiting: number;
  stop: AbortController;
}
