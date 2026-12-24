import { Command } from 'commander';
import type { DaemonClient } from '@backup-manager/shared/client';
import { printImages } from '../helpers/print.helper';

export const imagesCommand = (daemon: DaemonClient): Command =>
  new Command('images')
    .description(
      'List the Docker images for restore tests, and if they are safe to remove',
    )
    .action(async () => printImages(await daemon.listTestImages()));
