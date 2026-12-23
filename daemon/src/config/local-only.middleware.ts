import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import type { NextFunction, Request, Response } from 'express';
import { HttpExceptionFilter } from '@backup-manager/nest-shared';
import { LOCAL_HOST } from '@daemon-config/constants/local-only.constants';
import { RequestNotLocalException } from '@daemon-exceptions/request.exception';

const filter = new HttpExceptionFilter();

const isSameHost = (origin: string, host: string): boolean =>
  URL.canParse(origin) && new URL(origin).host === host.toLowerCase();

/** Refuses web pages: foreign Host (DNS rebinding) or Origin. */
export function localOnly(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const { host = '', origin } = request.headers;
  const foreignOrigin = origin !== undefined && !isSameHost(origin, host);
  if (LOCAL_HOST.test(host) && !foreignOrigin) return next();
  // Nest's filters don't see what a middleware of main.ts throws.
  filter.catch(
    new RequestNotLocalException(foreignOrigin ? origin : host),
    new ExecutionContextHost([request, response]),
  );
}
