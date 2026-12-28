import { ApiProperty } from '@nestjs/swagger';
import { createZodDto } from 'nestjs-zod';
import { AbstractDto } from '@backini/nest-shared';
import {
  CreateTokenRequestSchema,
  JoinRequestSchema,
} from '@backini/shared/api';
import type { Client } from '@clients/entities/client.entity';

export class CreateTokenDto extends createZodDto(CreateTokenRequestSchema) {}

export class JoinDto extends createZodDto(JoinRequestSchema) {}

export class TokenDto {
  @ApiProperty({ description: 'Never shown again.' })
  token: string;

  @ApiProperty()
  expiresAt: Date;

  constructor(token: string, expiresAt: Date) {
    this.token = token;
    this.expiresAt = expiresAt;
  }
}

export class ClientDto extends AbstractDto {
  @ApiProperty({ example: 'My laptop' })
  name: string;

  @ApiProperty({ description: 'Whether it can manage the clients.' })
  isAdmin: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The client that made its token, if known.',
  })
  createdBy: string | null;

  @ApiProperty({ description: 'SHA-256 of its public key.' })
  fingerprint: string;

  @ApiProperty()
  lastUsedAt: Date;

  constructor(client: Client) {
    super(client);
    this.name = client.name;
    this.isAdmin = client.isAdmin;
    this.createdBy = client.createdBy;
    this.fingerprint = client.fingerprint;
    this.lastUsedAt = client.lastUsedAt;
  }
}
