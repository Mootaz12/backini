import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SortOrder } from '@backini/nest-shared';
import { DaemonEvent } from '@backini/shared';
import {
  TagInUseException,
  TagNameTakenException,
  TagNotFoundException,
} from '@daemon-exceptions/tag.exception';
import { isForeignKeyViolation, isUniqueViolation } from '@database';
import type {
  CreateTagDto,
  TagDto,
  UpdateTagDto,
} from '@databases/dto/tag.dto';
import { DatabaseEntry } from '@databases/entities/database-entry.entity';
import { Tag } from '@databases/entities/tag.entity';
import { EventsService } from '@events';

@Injectable()
export class TagsService {
  constructor(
    @InjectRepository(Tag)
    private readonly repo: Repository<Tag>,
    @InjectRepository(DatabaseEntry)
    private readonly databases: Repository<DatabaseEntry>,
    private readonly events: EventsService,
  ) {}

  /** Oldest first. */
  async findAll(): Promise<TagDto[]> {
    const tags = await this.repo.find({ order: { createdAt: SortOrder.Asc } });
    return tags.map((tag) => tag.toDto());
  }

  /** Throws TagNotFoundException when there is none. */
  async findEntity(id: string): Promise<Tag> {
    const tag = await this.repo.findOneBy({ id });
    if (!tag) throw new TagNotFoundException(id);
    return tag;
  }

  create(tag: CreateTagDto, createdBy: string | null = null): Promise<TagDto> {
    return this.saveUnique(this.repo.create({ ...tag, createdBy }));
  }

  async update(id: string, changes: UpdateTagDto): Promise<TagDto> {
    const tag = await this.findEntity(id);
    return this.saveUnique(this.repo.merge(tag, changes));
  }

  /** Throws TagInUseException while a database has it. */
  async remove(id: string): Promise<void> {
    const tag = await this.findEntity(id);
    try {
      await this.repo.remove(tag);
    } catch (error) {
      if (!isForeignKeyViolation(error)) throw error;
      const users = await this.databases.findBy({ tag: { id } });
      throw new TagInUseException(users.map(({ name }) => name));
    }
    this.events.emit(DaemonEvent.Tags);
  }

  private async saveUnique(tag: Tag): Promise<TagDto> {
    try {
      const saved = await this.repo.save(tag);
      this.events.emit(DaemonEvent.Tags);
      // Databases are listed with their tag.
      this.events.emit(DaemonEvent.Databases);
      return saved.toDto();
    } catch (error) {
      if (isUniqueViolation(error)) throw new TagNameTakenException(tag.name);
      throw error;
    }
  }
}
