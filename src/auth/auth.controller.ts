import {
  Controller,
  Post,
  Get,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  Req,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { CreateUserDto } from '../users/dto/create-user.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { UserResponseDto } from '../users/dto/user-response.dto.js';
import { AuthGuard } from './guards/auth.guard.js';
import { Throttle } from '@nestjs/throttler';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiConflictResponse,
} from '@nestjs/swagger';

@Controller({ path: 'auth', version: '1' })
@ApiTags('Autenticación')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registrar una cuenta nueva con rol estudiante.' })
  @ApiCreatedResponse({ description: 'Cuenta creada.', type: UserResponseDto })
  @ApiBadRequestResponse({
    description: 'Correo o contraseña no cumplen la validación.',
  })
  @ApiConflictResponse({ description: 'El correo ya está registrado.' })
  async register(
    @Body() createUserDto: CreateUserDto,
  ): Promise<UserResponseDto> {
    return await this.authService.register(createUserDto);
  }

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar sesión y recibir un JWT Bearer.' })
  @ApiOkResponse({
    description: 'Credenciales correctas.',
    schema: {
      example: {
        accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        user: {
          id: 1,
          email: 'ana@example.com',
          role: 'student',
          createdAt: '2026-01-15T10:30:00.000Z',
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'El correo o la contraseña no cumplen la validación.',
  })
  @ApiUnauthorizedResponse({ description: 'Credenciales inválidas.' })
  async login(
    @Body() loginDto: LoginDto,
  ): Promise<{ accessToken: string; user: UserResponseDto }> {
    return await this.authService.login(loginDto);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consultar el perfil de la cuenta autenticada.' })
  @ApiOkResponse({ description: 'Perfil del usuario.', type: UserResponseDto })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  async getProfile(@Req() req: any): Promise<UserResponseDto> {
    return await this.authService.getProfile(req.user.sub);
  }
}
