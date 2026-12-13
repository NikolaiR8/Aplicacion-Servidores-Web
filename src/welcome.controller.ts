import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { WelcomeService } from './welcome.service.js';

@Controller({ path: 'welcome', version: '1' })
@ApiTags('Sistema')
export class WelcomeController {
  constructor(private readonly welcomeService: WelcomeService) {}

  @Get()
  @ApiOperation({ summary: 'Obtener mensaje de bienvenida de la API.' })
  @ApiOkResponse({
    description: 'Mensaje de bienvenida.',
    schema: { example: { message: 'Bienvenido a CourseHub API' } },
  })
  getWelcome(): { message: string } {
    return this.welcomeService.getMessage();
  }
}
