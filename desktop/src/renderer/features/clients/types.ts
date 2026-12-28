import type { ClientResponse } from '@backini/shared/api';

export interface ClientsTableProps {
  clients: ClientResponse[];
  /** Of this app, which can't remove itself. */
  ownFingerprint?: string;
  onRemove: (client: ClientResponse) => void;
}

export interface NewToken {
  /** Of the client it is for. */
  name: string;
  token: string;
}

export interface ClientFormProps {
  onCreated: (token: NewToken) => void;
  onClose: () => void;
}

export interface NewTokenDialogProps extends NewToken {
  onClose: () => void;
}

export interface RemoveClientDialogProps {
  client: ClientResponse;
  onRemoved: () => void;
  onClose: () => void;
}
