import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@backini/nest-shared';
import { ClientUnknownException } from '@daemon-exceptions/request.exception';
import { AdminOnly, Public } from '@clients/decorators/access.decorator';
import { ClientName } from '@clients/decorators/client-name.decorator';
import { Peer } from '@clients/decorators/peer.decorator';
import {
  ClientDto,
  CreateTokenDto,
  JoinDto,
  TokenDto,
} from '@clients/dto/client.dto';
import { ClientsService } from '@clients/services/clients.service';

@ApiTags('clients')
@Controller('clients')
export class ClientsController {
  constructor(private readonly clients: ClientsService) {}

  @Get()
  @AdminOnly()
  @ApiOperation({ summary: 'List the clients that joined' })
  @ApiOkResponse({ type: ClientDto, isArray: true })
  findAll(): Promise<ClientDto[]> {
    return this.clients.findAll();
  }

  @Post('tokens')
  @AdminOnly()
  @ApiOperation({ summary: 'Make a token, with which one client can join' })
  @ApiCreatedResponse({ type: TokenDto })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Name already taken (E0502).',
  })
  createToken(
    @Body() dto: CreateTokenDto,
    @ClientName() createdBy?: string,
  ): Promise<TokenDto> {
    return this.clients.createToken(dto, { createdBy });
  }

  @Post('join')
  @Public()
  @ApiOperation({
    summary: 'Join with a token',
    description: 'The client is then known by the key of its TLS certificate.',
  })
  @ApiCreatedResponse({ type: ClientDto })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'No certificate, or a wrong, used or expired token.',
  })
  join(
    @Body() { secret }: JoinDto,
    @Peer() fingerprint?: string,
  ): Promise<ClientDto> {
    if (!fingerprint) throw new ClientUnknownException();
    return this.clients.join(secret, fingerprint);
  }

  @Delete(':id')
  @AdminOnly()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a client, and disconnect it at once' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNoContentResponse({ description: 'Removed.' })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Client not found (E0501).',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'It is the one that asks (E0503).',
  })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Peer() fingerprint?: string,
  ): Promise<void> {
    return this.clients.remove(id, fingerprint);
  }
}
