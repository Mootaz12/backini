import { parseArgs } from 'node:util';
import { NestFactory } from '@nestjs/core';
import { DAEMON_NAME } from '@backini/shared';
import { CreateTokenRequestSchema } from '@backini/shared/api';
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
    });
    if (!data) throw new Error('Give one short name, in quotes');
    const { token } = await clients.createToken(data, {
      isAdmin: values.admin,
      createdBy: DAEMON_NAME,
    });
    const role = values.admin ? 'an admin' : 'a normal';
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
