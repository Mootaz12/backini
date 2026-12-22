import { contextBridge, ipcRenderer } from 'electron';
import { BridgeChannel } from '../bridge/bridge.constants';
import type { BackupManagerBridge } from '../bridge/bridge.types';

const bridge: BackupManagerBridge = {
  listDatabases: () => ipcRenderer.invoke(BridgeChannel.ListDatabases),
  createDatabase: (body) =>
    ipcRenderer.invoke(BridgeChannel.CreateDatabase, body),
  updateDatabase: (id, body) =>
    ipcRenderer.invoke(BridgeChannel.UpdateDatabase, id, body),
  deleteDatabase: (id) => ipcRenderer.invoke(BridgeChannel.DeleteDatabase, id),
};

contextBridge.exposeInMainWorld('backupManager', bridge);
