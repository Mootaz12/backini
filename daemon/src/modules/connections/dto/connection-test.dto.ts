import { ApiProperty } from '@nestjs/swagger';

/** What a successful connection test found. */
export class ConnectionTestDto {
  @ApiProperty({ example: 'PostgreSQL 17.12 (Debian 17.12-1.pgdg13+1)' })
  serverVersion: string;

  @ApiProperty({ example: 42 })
  durationMs: number;

  constructor(serverVersion: string, durationMs: number) {
    this.serverVersion = serverVersion;
    this.durationMs = durationMs;
  }
}
