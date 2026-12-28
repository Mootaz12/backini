import { parseArgs } from 'node:util';
import { NestFactory } from '@nestjs/core';
import { CreateTokenRequestSchema } from '@backup-manager/shared/api';
import { ClientsService } from '@clients';
import { TokenModule } from './token.module';

/** Needs no client: whoever runs it can already read the daemon's files. */
export async function printToken(args: string[]): Promise<void> {
  const { values, positionals } = parseArgs({
    args,
    options: { admin: { type: 'boolean' } },
    allowPositionals: true,
  });
  const app = await NestFactory.createApplicationContext(TokenModule, {
    logger: false,
    abortOnError: false,
  });
  try {
    const clients = app.get(ClientsService);
    const { data } = CreateTokenRequestSchema.safeParse({
      name: positionals.length === 1 ? positionals[0] : undefined,
      isAdmin: values.admin,
    });
    if (!data) throw new Error('Give one short name, in quotes');
    const { token } = await clients.createToken(data);
    const role = data.isAdmin ? 'an admin' : 'a normal';
    const hasAdmin = await clients.hasAdmin();
    console.error(
      hasAdmin
        ? `For ${role} client.`
        : 'The first client that joins is an admin.',
    );
    console.log(token);
  } finally {
    await app.close();
  }
}
