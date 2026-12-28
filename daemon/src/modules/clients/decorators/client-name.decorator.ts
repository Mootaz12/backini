import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { ClientRequest } from '@clients/types/client-request';

/** The name of the client that asks. */
export const ClientName = createParamDecorator(
  (_data, context: ExecutionContext) =>
    context.switchToHttp().getRequest<ClientRequest>().clientName,
);
