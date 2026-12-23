import { Command } from 'commander';
import type { DaemonClient } from '@backup-manager/shared/client';
import { printTags } from '../helpers/print.helper';
import { findTag } from '../helpers/tag.helper';
import type { TagOptions } from '../types';

export function tagsCommand(daemon: DaemonClient): Command {
  const tags = new Command('tags').description('Manage the tags of databases');

  tags
    .command('list')
    .description('List the tags, oldest first')
    .action(async () => printTags(await daemon.listTags()));

  tags
    .command('add')
    .description('Create a tag')
    .requiredOption('--name <name>', 'lowercase letters, digits and dashes')
    .requiredOption('--color <color>', 'like "#ae2f28", with the quotes')
    .action(async (options: TagOptions) =>
      printTags([await daemon.createTag(options)]),
    );

  tags
    .command('update')
    .argument('<name>')
    .description('Rename or recolor a tag; existing backups keep their name')
    .option('--name <name>', 'lowercase letters, digits and dashes')
    .option('--color <color>', 'like "#ae2f28", with the quotes')
    .action(async (name: string, options: Partial<TagOptions>) => {
      const { id } = await findTag(daemon, name);
      printTags([await daemon.updateTag(id, options)]);
    });

  tags
    .command('remove')
    .argument('<name>')
    .description('Delete a tag that no database uses')
    .action(async (name: string) => {
      const { id } = await findTag(daemon, name);
      await daemon.deleteTag(id);
      console.log('Tag removed.');
    });

  return tags;
}
