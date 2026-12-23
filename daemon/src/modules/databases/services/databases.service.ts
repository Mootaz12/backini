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
import {
  ConnectionsService,
  type ConnectionTarget,
  type ConnectionTestDto,
} from '@connections';
import { isUniqueViolation } from '@database';
import type { CreateDatabaseDto } from '@databases/dto/create-database.dto';
import type { DatabaseDto } from '@databases/dto/database.dto';
import type {
  TestConnectionDto,
  TestSavedConnectionDto,
} from '@databases/dto/test-connection.dto';
import type { UpdateDatabaseDto } from '@databases/dto/update-database.dto';
import { DatabaseEntry } from '@databases/entities/database-entry.entity';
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
    ...connection
  }: CreateDatabaseDto): Promise<DatabaseDto> {
    const target = this.toTarget(connection);
    await this.connections.test(target);
    const entry = this.repo.create({
      ...target,
      name,
      password: this.encryptPassword(target.password),
    });
    return (await this.saveUnique(entry)).toDto();
  }

  /** New connection settings are saved only once they work. */
  async update(
    id: string,
    { name, ...connection }: UpdateDatabaseDto,
  ): Promise<DatabaseDto> {
    if (changesConnection(await this.findEntry(id), connection)) {
      await this.testSavedConnection(id, connection);
    }
    // Read again: it may have been removed during the test.
    const entry = await this.findEntry(id);
    const { password, ...fields } = { name, ...connection };
    this.repo.merge(entry, fields);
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
    const entry = await this.findEntry(id);
    const stored = password === undefined && entry.password;
    return this.connections.test({
      engine: changes.engine ?? entry.engine,
      host: changes.host ?? entry.host,
      port: changes.port ?? entry.port,
      databaseName: changes.databaseName ?? entry.databaseName,
      username: changes.username ?? entry.username,
      sslMode: changes.sslMode ?? entry.sslMode,
      password: stored
        ? this.decryptPassword(entry.name, stored)
        : password || null,
    });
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
      throw error;
    }
  }
}

/** Renaming alone does not need the server. */
const changesConnection = (
  entry: DatabaseEntry,
  { password, ...changes }: TestSavedConnectionDto,
): boolean =>
  password !== undefined ||
  Object.entries(changes).some(
    ([field, value]) =>
      value !== undefined && value !== entry[field as keyof typeof changes],
  );
