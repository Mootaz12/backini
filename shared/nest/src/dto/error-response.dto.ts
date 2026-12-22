import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Shape of every error answer (see HttpExceptionFilter), for Swagger. */
export class ErrorResponseDto {
  @ApiProperty({ example: 404 })
  statusCode: number;

  @ApiPropertyOptional({
    description: 'Domain error code; absent for framework errors (validation).',
    example: 'E0101',
  })
  ErrorCode?: string;

  @ApiProperty({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: 'Database not found: 0b7e…',
  })
  message: string | string[];

  @ApiProperty({ example: 'DatabaseNotFound' })
  error: string;

  @ApiProperty({ type: String, format: 'date-time' })
  timestamp: string;

  @ApiProperty({ example: '/api/databases/0b7e…' })
  path: string;
}
