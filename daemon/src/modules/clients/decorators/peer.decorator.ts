import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { peerFingerprint } from '@clients/helpers/peer.helper';

/** The fingerprint of the key that the client proved to have. */
export const Peer = createParamDecorator((_data, context: ExecutionContext) =>
  peerFingerprint(context.switchToHttp().getRequest()),
);
