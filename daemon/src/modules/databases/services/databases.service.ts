import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SortOrder } from '@backup-manager/nest-shared';
import { DATABASE_ENGINES } from '@backup-manager/shared';
import {
  DatabaseNameTakenException,
  DatabaseNotFoundException,
} from '@daemon-exceptions/database.exception';
import { isUniqueViolation } from '@database';
import type { CreateDatabaseDto } from '@databases/dto/create-database.dto';
import type { DatabaseDto } from '@databases/dto/database.dto';
import type { UpdateDatabaseDto } from '@databases/dto/update-database.dto';
import { DatabaseEntry } from '@databases/entities/database-entry.entity';
import { SecretsService } from '@secrets';

@Injectable()
export class DatabasesService {
  constructor(
    @InjectRepository(DatabaseEntry)
    private readonly repo: Repository<DatabaseEntry>,
    private readonly secrets: SecretsService,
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

  async create({
    password,
    ...fields
  }: CreateDatabaseDto): Promise<DatabaseDto> {
    const entry = this.repo.create({
      ...fields,
      port: fields.port ?? DATABASE_ENGINES[fields.engine].defaultPort,
      password: this.encryptPassword(password),
    });
    return (await this.saveUnique(entry)).toDto();
  }

  async update(
    id: string,
    { password, ...fields }: UpdateDatabaseDto,
  ): Promise<DatabaseDto> {
    const entry = await this.findEntry(id);
    this.repo.merge(entry, fields);
    if (password !== undefined) {
      entry.password = this.encryptPassword(password);
    }
    return (await this.saveUnique(entry)).toDto();
  }

  async remove(id: string): Promise<void> {
    const { affected } = await this.repo.delete({ id });
    if (!affected) throw new DatabaseNotFoundException(id);
  }

  /** An empty password means none. */
  private encryptPassword(password?: string | null): string | null {
    return password ? this.secrets.encrypt(password) : null;
  }

  private async findEntry(id: string): Promise<DatabaseEntry> {
    const entry = await this.repo.findOneBy({ id });
    if (!entry) throw new DatabaseNotFoundException(id);
    return entry;
  }

  private async saveUnique(entry: DatabaseEntry): Promise<DatabaseEntry> {
    try {
      return await this.repo.save(entry);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new DatabaseNameTakenException(entry.name);
      }
      throw error;
    }
  }
}
