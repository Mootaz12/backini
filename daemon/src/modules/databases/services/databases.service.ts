import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SortOrder } from '@backup-manager/nest-shared';
import { DaemonEvent, DATABASE_ENGINES, ERRORS } from '@backup-manager/shared';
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

@Injectable()
export class DatabasesService {
  constructor(
    @InjectRepository(DatabaseEntry)
    private readonly repo: Repository<DatabaseEntry>,
    private readonly secrets: SecretsService,
    private readonly connections: ConnectionsService,
    private readonly events: EventsService,
    private readonly tags: TagsService,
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
    ...connection
  }: CreateDatabaseDto): Promise<DatabaseDto> {
    const tag = await this.tags.findEntity(tagId);
    const target = this.toTarget(connection);
    const tested = await this.connections.test(target);
    const entry = this.repo.create({
      ...target,
      name,
      tag,
      backupFormat,
      testRestore,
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
      ...connection
    }: UpdateDatabaseDto,
  ): Promise<DatabaseDto> {
    const tag = tagId ? await this.tags.findEntity(tagId) : undefined;
    if (this.changesConnection(await this.findEntry(id), connection)) {
      this.prepareTool(await this.testSavedConnection(id, connection));
    }
    // Read again: it may have been removed during the test.
    const entry = await this.findEntry(id);
    const { password, ...settings } = connection;
    this.repo.merge(entry, { name, backupFormat, testRestore, ...settings });
    if (tag) entry.tag = tag;
    if (password !== undefined) {
      entry.password = this.encryptPassword(password);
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
    { password, ...changes }: TestSavedConnectionDto,
  ): Promise<ConnectionTestDto> {
    const saved = await this.findTarget(id, password === undefined);
    return this.connections.test({
      engine: changes.engine ?? saved.engine,
      host: changes.host ?? saved.host,
      port: changes.port ?? saved.port,
      databaseName: changes.databaseName ?? saved.databaseName,
      username: changes.username ?? saved.username,
      sslMode: changes.sslMode ?? saved.sslMode,
      password: password || saved.password,
    });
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
  private prepareTool({ engine, serverMajor }: ConnectionTestDto): void {
    this.connections.prepareTool(engine, serverMajor).catch(() => undefined);
  }

  private toTarget(connection: TestConnectionDto): ConnectionTarget {
    return {
      ...connection,
      port: connection.port ?? DATABASE_ENGINES[connection.engine].defaultPort,
      password: connection.password || null,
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
      // The tag was deleted meanwhile.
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
