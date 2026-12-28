import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  AdminOnlyException,
  ClientUnknownException,
} from '@daemon-exceptions/request.exception';
import { ADMIN_ONLY, IS_PUBLIC } from '@clients/constants/clients.constants';
import { peerFingerprint } from '@clients/helpers/peer.helper';
import { ClientSocketsService } from '@clients/services/client-sockets.service';
import { ClientsService } from '@clients/services/clients.service';
import type { ClientRequest } from '@clients/types/client-request';

/** Every route needs a client that joined, known by its key. */
@Injectable()
export class ClientGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly clients: ClientsService,
    private readonly sockets: ClientSocketsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const has = (mark: string) =>
      this.reflector.getAllAndOverride<boolean>(mark, [
        context.getHandler(),
        context.getClass(),
      ]);
    if (has(IS_PUBLIC)) return true;
    const request = context.switchToHttp().getRequest<ClientRequest>();
    const fingerprint = peerFingerprint(request);
    const client = fingerprint && (await this.clients.recognise(fingerprint));
    if (!client) throw new ClientUnknownException();
    if (has(ADMIN_ONLY) && !client.isAdmin) throw new AdminOnlyException();
    request.clientName = client.name;
    this.sockets.add(client.fingerprint, request.socket);
    return true;
  }
}
