import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';

import { CoursesService } from './courses.service.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { CoursesQueryDto } from './dto/courses-query.dto.js';
import { CourseResponseDto } from './dto/course-response.dto.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { AuthenticatedUser } from '../auth/authenticated-user.interface.js';
import { UserRole } from '../users/user-role.enum.js';
import { UpdateCourseUseCase } from './use-cases/update-course.use-case.js';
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
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

@Controller({ path: 'courses', version: '1' })
@ApiTags('Cursos')
export class CoursesController {
  constructor(
    private readonly coursesService: CoursesService,
    private readonly updateCourseUseCase: UpdateCourseUseCase,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Listar cursos públicamente con paginación y filtros.',
  })
  @ApiQuery({
    name: 'level',
    required: false,
    type: String,
    example: 'beginner',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    example: 10,
    description: 'Máximo 50.',
  })
  @ApiQuery({ name: 'sortBy', required: false, enum: ['id', 'title', 'level'] })
  @ApiQuery({ name: 'order', required: false, enum: ['ASC', 'DESC'] })
  @ApiOkResponse({
    description: 'Página de cursos.',
    schema: {
      example: {
        items: [
          {
            id: 1,
            title: 'NestJS desde cero',
            level: 'beginner',
            createdByUserId: 2,
          },
        ],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      },
    },
  })
  findAll(@Query() query: CoursesQueryDto) {
    return this.coursesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un curso por identificador.' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({ description: 'Curso encontrado.', type: CourseResponseDto })
  @ApiNotFoundResponse({ description: 'El curso no existe.' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.coursesService.findOne(id);
  }

  @Post()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear un curso como administrador o docente.' })
  @ApiBody({
    type: CreateCourseDto,
    examples: {
      curso: { value: { title: 'NestJS desde cero', level: 'beginner' } },
    },
  })
  @ApiCreatedResponse({
    description: 'Curso creado.',
    type: CourseResponseDto,
    schema: {
      example: {
        id: 1,
        title: 'NestJS desde cero',
        level: 'beginner',
        createdByUserId: 2,
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'El cuerpo no cumple la validación del DTO.',
  })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  @ApiForbiddenResponse({ description: 'El rol no puede crear cursos.' })
  create(
    @Body() createCourseDto: CreateCourseDto,
    @Req() request: { user: AuthenticatedUser },
  ) {
    return this.coursesService.create(createCourseDto, request.user);
  }

  @Patch(':id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Actualizar un curso propio como docente o cualquier curso como administrador.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiBody({
    type: UpdateCourseDto,
    examples: { cambio: { value: { title: 'NestJS avanzado' } } },
  })
  @ApiOkResponse({
    description: 'Curso actualizado.',
    type: CourseResponseDto,
    schema: {
      example: {
        id: 1,
        title: 'NestJS avanzado',
        level: 'beginner',
        createdByUserId: 2,
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'El cuerpo o el identificador no son válidos.',
  })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  @ApiForbiddenResponse({
    description: 'El docente no es propietario del curso.',
  })
  @ApiNotFoundResponse({ description: 'El curso no existe.' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateCourseDto,
    @Req() request: { user: AuthenticatedUser },
  ) {
    return this.updateCourseUseCase.execute(id, body, request.user);
  }

  @Delete(':id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar un curso (solo administrador).' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({
    description: 'Curso eliminado.',
    schema: {
      example: {
        id: 1,
        title: 'NestJS desde cero',
        level: 'beginner',
        createdByUserId: 2,
      },
    },
  })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  @ApiForbiddenResponse({
    description: 'Solo un administrador puede eliminar cursos.',
  })
  @ApiNotFoundResponse({ description: 'El curso no existe.' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.coursesService.remove(id);
  }
}
