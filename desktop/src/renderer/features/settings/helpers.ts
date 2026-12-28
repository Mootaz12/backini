import { toAddress } from '@backup-manager/shared';
import type { ConnectionInfo } from '../../../bridge/bridge.types';
import type { ConnectionFormValues } from './types';

export const toFormValues = ({
  url,
}: ConnectionInfo): ConnectionFormValues => ({
  address: toAddress(url),
  token: '',
});
