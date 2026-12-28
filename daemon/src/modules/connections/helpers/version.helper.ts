/** "MySQL 8.4.7" → "mysql:8.4.7", then "mysql:8.4". */
export function toImages(repository: string, version: string): string[] {
  const [exact, minor] = /(\d+\.\d+)(?:\.\d+)?/.exec(version) ?? [];
  return exact
    ? [...new Set([exact, minor])].map((tag) => `${repository}:${tag}`)
    : [];
}
