import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import dayjs from 'dayjs';
import { LessThan, Not, type Repository } from 'typeorm';
import { DaemonEvent, TOKEN_MINUTES } from '@backini/shared';
import {
  createJoinSecret,
  formatJoinToken,
  type Identity,
  identityFingerprint,
} from '@backini/shared/node';
import {
  ClientInUseException,
  ClientNameTakenException,
  ClientNotFoundException,
  TokenExpiredException,
  TokenInvalidException,
} from '@daemon-exceptions/client.exception';
import { OLDEST_FIRST } from '@database';
import {
  EXPIRED_KEPT_DAYS,
  IDENTITY,
  LAST_USED_STEP_MS,
} from '@clients/constants/clients.constants';
import {
  type ClientDto,
  type CreateTokenDto,
  TokenDto,
} from '@clients/dto/client.dto';
import { Client } from '@clients/entities/client.entity';
import { ClientToken } from '@clients/entities/client-token.entity';
import { hashSecret } from '@clients/helpers/peer.helper';
import { ClientSocketsService } from '@clients/services/client-sockets.service';
import type { TokenOrigin } from '@clients/types/token-origin';
import { EventsService } from '@events';

@Injectable()
export class ClientsService {
  constructor(
    @InjectRepository(Client)
    private readonly clients: Repository<Client>,
    @InjectRepository(ClientToken)
    private readonly tokens: Repository<ClientToken>,
    @Inject(IDENTITY)
    private readonly identity: Identity,
    private readonly sockets: ClientSocketsService,
    private readonly events: EventsService,
  ) {}

  async findAll(): Promise<ClientDto[]> {
    const clients = await this.clients.find({ order: OLDEST_FIRST });
    return clients.map((client) => client.toDto());
  }

  hasAdmin(): Promise<boolean> {
    return this.clients.existsBy({ isAdmin: true });
  }

  /** Another one for the same name replaces it; only its hash is kept. */
  async createToken(
    { name }: CreateTokenDto,
    { isAdmin = false, createdBy = null }: TokenOrigin = {},
  ): Promise<TokenDto> {
    if (await this.clients.existsBy({ name })) {
      throw new ClientNameTakenException(name);
    }
    const forgotten = dayjs().subtract(EXPIRED_KEPT_DAYS, 'day').toDate();
    await this.tokens.delete({ expiresAt: LessThan(forgotten) });
    await this.tokens.delete({ name });
    const secret = createJoinSecret();
    const { expiresAt } = await this.tokens.save(
      this.tokens.create({
        name,
        isAdmin,
        createdBy,
        secretHash: hashSecret(secret),
        expiresAt: dayjs().add(TOKEN_MINUTES, 'minute').toDate(),
      }),
    );
    const fingerprint = identityFingerprint(this.identity);
    return new TokenDto(formatJoinToken({ fingerprint, secret }), expiresAt);
  }

  /** The token is used up; a client that joins again is replaced. */
  async join(secret: string, fingerprint: string): Promise<ClientDto> {
    const secretHash = hashSecret(secret);
    const token = await this.tokens.findOneBy({ secretHash });
    if (!token) throw new TokenInvalidException();
    if (dayjs().isAfter(token.expiresAt)) throw new TokenExpiredException();
    const { name, isAdmin, createdBy } = token;
    if (await this.clients.existsBy({ name, fingerprint: Not(fingerprint) })) {
      throw new ClientNameTakenException(name);
    }
    // Of two that use it at once, only one removes it.
    const { affected } = await this.tokens.delete(token.id);
    if (!affected) throw new TokenInvalidException();
    await this.clients.delete({ fingerprint });
    const client = await this.clients.save(
      this.clients.create({
        name,
        // Without one, nobody could manage the clients.
        isAdmin: isAdmin || !(await this.hasAdmin()),
        createdBy,
        fingerprint,
        lastUsedAt: dayjs().toDate(),
      }),
    );
    this.events.emit(DaemonEvent.Clients);
    return client.toDto();
  }

  /** The client that has this key, noted as used now. */
  async recognise(fingerprint: string): Promise<Client | null> {
    const longAgo = dayjs().subtract(LAST_USED_STEP_MS, 'ms').toDate();
    await this.clients.update(
      { fingerprint, lastUsedAt: LessThan(longAgo) },
      { lastUsedAt: dayjs().toDate() },
    );
    // Read last: it can have been removed meanwhile.
    return this.clients.findOneBy({ fingerprint });
  }

  /** Disconnects it at once; the tokens it made stop working. */
  async remove(id: string, usedFingerprint?: string): Promise<void> {
    const client = await this.clients.findOneBy({ id });
    if (!client) throw new ClientNotFoundException(id);
    if (client.fingerprint === usedFingerprint) {
      throw new ClientInUseException();
    }
    await this.tokens.delete({ createdBy: client.name });
    await this.clients.delete(id);
    this.sockets.closeAll(client.fingerprint);
    this.events.emit(DaemonEvent.Clients);
  }
}
