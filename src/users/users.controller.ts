import {
  Controller,
  Post,
  Patch,
  Param,
  ParseIntPipe,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import { SetRoleDto } from './dto/set-role.dto.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from './user-role.enum.js';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiConflictResponse,
} from '@nestjs/swagger';

@Controller({ path: 'users', version: '1' })
@ApiTags('Usuarios')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Crear una cuenta de usuario con rol estudiante.' })
  @ApiBody({ type: CreateUserDto })
  @ApiCreatedResponse({ description: 'Usuario creado.', type: UserResponseDto })
  @ApiBadRequestResponse({
    description: 'Correo o contraseña no cumplen la validación.',
  })
  @ApiConflictResponse({ description: 'El correo ya está registrado.' })
  async create(@Body() createUserDto: CreateUserDto): Promise<UserResponseDto> {
    return await this.usersService.create(createUserDto);
  }

  @Patch(':id/role')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Cambiar el rol de una cuenta (solo administrador).',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiBody({ type: SetRoleDto })
  @ApiOkResponse({ description: 'Rol actualizado.', type: UserResponseDto })
  @ApiBadRequestResponse({
    description: 'El identificador o rol no son válidos.',
  })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  @ApiForbiddenResponse({
    description: 'Solo un administrador puede cambiar roles.',
  })
  @ApiNotFoundResponse({ description: 'El usuario no existe.' })
  setRole(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SetRoleDto,
  ): Promise<UserResponseDto> {
    return this.usersService.setRole(id, dto.role);
  }
}
