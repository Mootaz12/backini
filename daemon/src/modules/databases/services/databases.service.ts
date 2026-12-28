import { isAbsolute } from 'node:path';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SortOrder } from '@backini/nest-shared';
import { DaemonEvent, DATABASE_ENGINES, ERRORS } from '@backini/shared';
import {
  DatabaseConnectionException,
  DatabaseNameTakenException,
  DatabaseNotFoundException,
} from '@daemon-exceptions/database.exception';
import { TagNotFoundException } from '@daemon-exceptions/tag.exception';
import {
  ConnectionsService,
  type ConnectionTarget,
  type ConnectionTestDto,
} from '@connections';
import { isForeignKeyViolation, isUniqueViolation } from '@database';
import {
  NO_SERVER,
  SERVER_FIELDS,
} from '@databases/constants/databases.constants';
import type { CreateDatabaseDto } from '@databases/dto/create-database.dto';
import type { DatabaseDto } from '@databases/dto/database.dto';
import type {
  TestConnectionDto,
  TestSavedConnectionDto,
} from '@databases/dto/test-connection.dto';
import type { UpdateDatabaseDto } from '@databases/dto/update-database.dto';
import { DatabaseEntry } from '@databases/entities/database-entry.entity';
import { TagsService } from '@databases/services/tags.service';
import { EventsService } from '@events';
import { SecretsService } from '@secrets';
import { BackupStorage } from '@storage';

@Injectable()
export class DatabasesService {
  constructor(
    @InjectRepository(DatabaseEntry)
    private readonly repo: Repository<DatabaseEntry>,
    private readonly secrets: SecretsService,
    private readonly connections: ConnectionsService,
    private readonly events: EventsService,
    private readonly tags: TagsService,
    private readonly storage: BackupStorage,
  ) {}

  /** Newest first. */
  async findAll(): Promise<DatabaseDto[]> {
    const entries = await this.repo.find({
      order: { createdAt: SortOrder.Desc },
    });
    return entries.map((entry) => entry.toDto());
  }

  /** Throws DatabaseNotFoundException when there is none. */
  async findById(id: string): Promise<DatabaseDto> {
    return (await this.findEntry(id)).toDto();
  }

  /** Saves it only once the daemon could log in to it. */
  async create({
    name,
    tagId,
    backupFormat,
    testRestore,
    backupFolder,
    ...connection
  }: CreateDatabaseDto): Promise<DatabaseDto> {
    const tag = await this.tags.findEntity(tagId);
    if (backupFolder) await this.storage.checkFolder(backupFolder);
    const target = this.toTarget(connection);
    const tested = await this.connections.test(target);
    const entry = this.repo.create({
      ...target,
      name,
      tag,
      backupFormat,
      testRestore,
      backupFolder: backupFolder || null,
      password: this.encryptPassword(target.password),
    });
    const saved = await this.saveUnique(entry);
    this.prepareTool(tested);
    return saved.toDto();
  }

  /** New connection settings are saved only once they work. */
  async update(
    id: string,
    {
      name,
      tagId,
      backupFormat,
      testRestore,
      backupFolder,
      ...connection
    }: UpdateDatabaseDto,
  ): Promise<DatabaseDto> {
    const tag = tagId ? await this.tags.findEntity(tagId) : undefined;
    if (backupFolder) await this.storage.checkFolder(backupFolder);
    let target: ConnectionTarget | undefined;
    if (this.changesConnection(await this.findEntry(id), connection)) {
      target = await this.changeTarget(id, connection);
      this.prepareTool(await this.connections.test(target));
    }
    // Read again: it may have been removed during the test.
    const entry = await this.findEntry(id);
    this.repo.merge(entry, { name, backupFormat, testRestore });
    if (tag) entry.tag = tag;
    if (backupFolder !== undefined) entry.backupFolder = backupFolder || null;
    if (target) {
      const { password, ...settings } = target;
      this.repo.merge(entry, settings);
      // Else it stays as it is, encrypted.
      if (connection.password !== undefined || !password) {
        entry.password = this.encryptPassword(connection.password && password);
      }
    }
    return (await this.saveUnique(entry)).toDto();
  }

  async remove(id: string): Promise<void> {
    const { affected } = await this.repo.delete({ id });
    if (!affected) throw new DatabaseNotFoundException(id);
    this.events.emit(DaemonEvent.Databases);
  }

  testConnection(connection: TestConnectionDto): Promise<ConnectionTestDto> {
    return this.connections.test(this.toTarget(connection));
  }

  /** Tests a saved database with `changes`, without saving them. */
  async testSavedConnection(
    id: string,
    changes: TestSavedConnectionDto,
  ): Promise<ConnectionTestDto> {
    return this.connections.test(await this.changeTarget(id, changes));
  }

  private async changeTarget(
    id: string,
    { password, ...changes }: TestSavedConnectionDto,
  ): Promise<ConnectionTarget> {
    const saved = await this.findTarget(id, password === undefined);
    const target = this.toTarget({
      engine: changes.engine ?? saved.engine,
      host: changes.host ?? saved.host,
      port: changes.port ?? saved.port,
      databaseName: changes.databaseName ?? saved.databaseName,
      username: changes.username ?? saved.username,
      sslMode: changes.sslMode ?? saved.sslMode,
      password: password || saved.password,
    });
    // Else a client could have it sent to a server of its own.
    const isSameServer = SERVER_FIELDS.every(
      (field) => target[field] === saved[field],
    );
    if (!password && target.password && !isSameServer) {
      throw new DatabaseConnectionException(ERRORS.Database.PASSWORD_NEEDED);
    }
    return target;
  }

  /** How to connect to a saved database. */
  async findTarget(id: string, withPassword = true): Promise<ConnectionTarget> {
    const entry = await this.findEntry(id);
    return {
      engine: entry.engine,
      host: entry.host,
      port: entry.port,
      databaseName: entry.databaseName,
      username: entry.username,
      sslMode: entry.sslMode,
      password:
        withPassword && entry.password
          ? this.decryptPassword(entry.name, entry.password)
          : null,
    };
  }

  /** Ahead of the first backup, which tries again if it fails. */
  private prepareTool(tested: ConnectionTestDto): void {
    const { engine, serverMajor: major, serverVersion: name } = tested;
    this.connections
      .prepareTool(engine, { name, major })
      .catch(() => undefined);
  }

  /** Complete, or it throws DatabaseConnectionException. */
  private toTarget(connection: TestConnectionDto): ConnectionTarget {
    const { engine, databaseName, host, port, username, password, sslMode } =
      connection;
    const { isFile, defaultPort, nameMaxLength, userMaxLength } =
      DATABASE_ENGINES[engine];
    if (isFile) {
      if (!isAbsolute(databaseName)) {
        throw new DatabaseConnectionException(
          ERRORS.Database.FILE_PATH_INCOMPLETE,
          databaseName,
        );
      }
      return { ...NO_SERVER, engine, databaseName };
    }
    if (!host || !username) {
      throw new DatabaseConnectionException(ERRORS.Database.SERVER_INCOMPLETE);
    }
    // The server would cut them, and open another database.
    if (username.length > userMaxLength) {
      throw new DatabaseConnectionException(
        ERRORS.Database.LOGIN_REFUSED,
        username,
      );
    }
    if (databaseName.length > nameMaxLength) {
      throw new DatabaseConnectionException(
        ERRORS.Database.MISSING_ON_SERVER,
        databaseName,
      );
    }
    return {
      engine,
      databaseName,
      host,
      port: port || defaultPort,
      username,
      password: password || null,
      sslMode,
    };
  }

  /** An empty password means none. */
  private encryptPassword(password?: string | null): string | null {
    return password ? this.secrets.encrypt(password) : null;
  }

  /** Fails when secret.key is not the one that encrypted it. */
  private decryptPassword(name: string, encrypted: string): string {
    try {
      return this.secrets.decrypt(encrypted);
    } catch {
      throw new DatabaseConnectionException(
        ERRORS.Database.PASSWORD_UNREADABLE,
        name,
      );
    }
  }

  private async findEntry(id: string): Promise<DatabaseEntry> {
    const entry = await this.repo.findOneBy({ id });
    if (!entry) throw new DatabaseNotFoundException(id);
    return entry;
  }

  private async saveUnique(entry: DatabaseEntry): Promise<DatabaseEntry> {
    try {
      const saved = await this.repo.save(entry);
      this.events.emit(DaemonEvent.Databases);
      return saved;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new DatabaseNameTakenException(entry.name);
      }
      // The tag was removed meanwhile.
      if (isForeignKeyViolation(error)) {
        throw new TagNotFoundException(entry.tag.id);
      }
      throw error;
    }
  }

  /** Renaming alone does not need the server. */
  private changesConnection(
    entry: DatabaseEntry,
    { password, ...changes }: TestSavedConnectionDto,
  ): boolean {
    return (
      password !== undefined ||
      Object.entries(changes).some(
        ([field, value]) =>
          value !== undefined && value !== entry[field as keyof typeof changes],
      )
    );
  }
}
