import type { ClientResponse } from '@backini/shared/api';
import type {
  ConnectionInfo,
  ConnectionInput,
} from '../../../bridge/bridge.types';

export type ConnectionFormValues = ConnectionInput;

export interface SettingsPageProps {
  onBack: () => void;
}

export interface ConnectionProps {
  connection: ConnectionInfo;
}

export interface ClientsTableProps extends ConnectionProps {
  clients: ClientResponse[];
  onRemove: (client: ClientResponse) => void;
}

export interface NewTokenDialogProps {
  /** Of the client it is for. */
  name: string;
  token: string;
  onClose: () => void;
}

export interface RemoveClientDialogProps {
  client: ClientResponse;
  onClose: () => void;
}

export interface CopyTextProps {
  text: string;
}
