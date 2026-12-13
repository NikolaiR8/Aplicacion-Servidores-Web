import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service.js';

@Controller({ version: '1' })
@ApiTags('Sistema')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'Verificar el estado de disponibilidad de la API.' })
  @ApiOkResponse({
    description: 'La API está en línea.',
    schema: { example: 'CourseHub API está en línea' },
  })
  getHello(): string {
    return this.appService.getHello();
  }
}
