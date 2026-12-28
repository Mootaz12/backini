import { Command } from 'commander';
import type { DaemonClient } from '@backini/shared/client';
import { printImages } from '../helpers/print.helper';

export const imagesCommand = (daemon: DaemonClient): Command =>
  new Command('images')
    .description(
      'List the Podman images for backups and restore tests, and if they are safe to remove',
    )
    .action(async () => printImages(await daemon.listTestImages()));
