import type {
  ConnectionInfo,
  ConnectionInput,
} from '../../../bridge/bridge.types';

export type ConnectionFormValues = ConnectionInput;

export interface ConnectionProps {
  connection: ConnectionInfo;
}
