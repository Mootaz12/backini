import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import type { DaemonEvent } from '@backup-manager/shared';
import {
  BridgeChannel,
  CONNECTION_CHANGED_CHANNEL,
  DAEMON_EVENT_CHANNEL,
} from '../bridge/bridge.constants';
import type { BackupManagerBridge } from '../bridge/bridge.types';

const bridge: BackupManagerBridge = {
  onDaemonEvent: (listener) => {
    const forward = (_event: IpcRendererEvent, event: DaemonEvent) =>
      listener(event);
    ipcRenderer.on(DAEMON_EVENT_CHANNEL, forward);
    return () => void ipcRenderer.off(DAEMON_EVENT_CHANNEL, forward);
  },
  onConnectionChanged: (listener) => {
    const forward = () => listener();
    ipcRenderer.on(CONNECTION_CHANGED_CHANNEL, forward);
    return () => void ipcRenderer.off(CONNECTION_CHANGED_CHANNEL, forward);
  },
  getConnection: () => ipcRenderer.invoke(BridgeChannel.GetConnection),
  saveConnection: (body) =>
    ipcRenderer.invoke(BridgeChannel.SaveConnection, body),
  listClients: () => ipcRenderer.invoke(BridgeChannel.ListClients),
  createToken: (body) => ipcRenderer.invoke(BridgeChannel.CreateToken, body),
  removeClient: (id) => ipcRenderer.invoke(BridgeChannel.RemoveClient, id),
  copyText: (text) => ipcRenderer.invoke(BridgeChannel.CopyText, text),
  findNewVersion: () => ipcRenderer.invoke(BridgeChannel.FindNewVersion),
  updateApp: () => ipcRenderer.invoke(BridgeChannel.UpdateApp),
  listDatabases: () => ipcRenderer.invoke(BridgeChannel.ListDatabases),
  createDatabase: (body) =>
    ipcRenderer.invoke(BridgeChannel.CreateDatabase, body),
  updateDatabase: (id, body) =>
    ipcRenderer.invoke(BridgeChannel.UpdateDatabase, id, body),
  removeDatabase: (id, removeBackups) =>
    ipcRenderer.invoke(BridgeChannel.RemoveDatabase, id, removeBackups),
  chooseFile: (current) =>
    ipcRenderer.invoke(BridgeChannel.ChooseFile, current),
  chooseFolder: (current) =>
    ipcRenderer.invoke(BridgeChannel.ChooseFolder, current),
  listHealthChecks: (databaseId, query) =>
    ipcRenderer.invoke(BridgeChannel.ListHealthChecks, databaseId, query),
  listLatestHealthChecks: () =>
    ipcRenderer.invoke(BridgeChannel.ListLatestHealthChecks),
  listTags: () => ipcRenderer.invoke(BridgeChannel.ListTags),
  createTag: (body) => ipcRenderer.invoke(BridgeChannel.CreateTag, body),
  updateTag: (id, body) =>
    ipcRenderer.invoke(BridgeChannel.UpdateTag, id, body),
  removeTag: (id) => ipcRenderer.invoke(BridgeChannel.RemoveTag, id),
  prepareBackupTool: (body) =>
    ipcRenderer.invoke(BridgeChannel.PrepareBackupTool, body),
  listSchedules: () => ipcRenderer.invoke(BridgeChannel.ListSchedules),
  saveSchedule: (databaseId, body) =>
    ipcRenderer.invoke(BridgeChannel.SaveSchedule, databaseId, body),
  pauseSchedule: (databaseId, isPaused) =>
    ipcRenderer.invoke(BridgeChannel.PauseSchedule, databaseId, isPaused),
  removeSchedule: (databaseId) =>
    ipcRenderer.invoke(BridgeChannel.RemoveSchedule, databaseId),
  listBackups: (databaseId) =>
    ipcRenderer.invoke(BridgeChannel.ListBackups, databaseId),
  listAllBackups: () => ipcRenderer.invoke(BridgeChannel.ListAllBackups),
  getDefaultFolder: () => ipcRenderer.invoke(BridgeChannel.GetDefaultFolder),
  startBackup: (databaseId) =>
    ipcRenderer.invoke(BridgeChannel.StartBackup, databaseId),
  listTestImages: () => ipcRenderer.invoke(BridgeChannel.ListTestImages),
  testConnection: (body) =>
    ipcRenderer.invoke(BridgeChannel.TestConnection, body),
  testSavedConnection: (id, changes) =>
    ipcRenderer.invoke(BridgeChannel.TestSavedConnection, id, changes),
};

contextBridge.exposeInMainWorld('backupManager', bridge);
