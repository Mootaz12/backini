import { Controller, Get } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@backup-manager/nest-shared';
import { TestImageDto } from '@test-images/dto/test-image.dto';
import { TestImagesService } from '@test-images/services/test-images.service';

@ApiTags('test-images')
@Controller('test-images')
export class TestImagesController {
  constructor(private readonly images: TestImagesService) {}

  @Get()
  @ApiOperation({
    summary: 'List the Podman images of the restore tests on this computer',
  })
  @ApiOkResponse({ type: TestImageDto, isArray: true })
  @ApiUnprocessableEntityResponse({
    type: ErrorResponseDto,
    description: 'Podman does not answer (E0210).',
  })
  findAll(): Promise<TestImageDto[]> {
    return this.images.findAll();
  }
}
