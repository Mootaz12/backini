import type { Socket } from 'node:net';
import { Injectable } from '@nestjs/common';

/** The open connections of each key, to close them on removal. */
@Injectable()
export class ClientSocketsService {
  private readonly sockets = new Map<string, Set<Socket>>();

  add(fingerprint: string, socket: Socket): void {
    const open = this.sockets.get(fingerprint) ?? new Set();
    if (open.has(socket)) return;
    this.sockets.set(fingerprint, open.add(socket));
    socket.once('close', () => {
      open.delete(socket);
      if (!open.size) this.sockets.delete(fingerprint);
    });
  }

  closeAll(fingerprint: string): void {
    for (const socket of [...(this.sockets.get(fingerprint) ?? [])]) {
      socket.destroy();
    }
  }
}
