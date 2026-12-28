import type { Request } from 'express';

export interface ClientRequest extends Request {
  /** Of the client that asks, once the guard knows it. */
  clientName?: string;
}
