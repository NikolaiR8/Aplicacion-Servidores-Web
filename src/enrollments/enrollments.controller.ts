import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Query,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { EnrollmentsService } from './enrollments.service.js';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto.js';
import { EnrollmentsQueryDto } from './dto/enrollments-query.dto.js';
import { EnrollmentResponseDto } from './dto/enrollment-response.dto.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/user-role.enum.js';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

@Controller({ version: '1' })
@ApiTags('Matrículas')
export class EnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Post('enrollments')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Matricular un estudiante en un curso.' })
  @ApiBody({
    type: CreateEnrollmentDto,
    examples: { matricula: { value: { studentId: 1, courseId: 2 } } },
  })
  @ApiCreatedResponse({
    description: 'Matrícula creada.',
    type: EnrollmentResponseDto,
    schema: {
      example: {
        id: 1,
        student: { id: 1, name: 'Ana Pérez' },
        course: { id: 2, title: 'NestJS desde cero' },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'El estudiante está inactivo o el cuerpo no es válido.',
  })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  @ApiForbiddenResponse({
    description: 'El rol no puede gestionar matrículas.',
  })
  @ApiNotFoundResponse({
    description: 'No existe el estudiante o el curso indicado.',
  })
  @ApiConflictResponse({
    description: 'El estudiante ya está matriculado en este curso.',
  })
  create(@Body() createEnrollmentDto: CreateEnrollmentDto) {
    return this.enrollmentsService.create(createEnrollmentDto);
  }

  @Get('enrollments')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consultar matrículas con filtros y paginación.' })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    example: 'NestJS',
  })
  @ApiQuery({ name: 'studentId', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'courseId', required: false, type: Number, example: 2 })
  @ApiQuery({ name: 'activeOnly', required: false, enum: ['true', 'false'] })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    example: 10,
    description: 'Máximo 50.',
  })
  @ApiOkResponse({
    description: 'Página de matrículas.',
    schema: {
      example: {
        items: [
          {
            id: 1,
            student: { id: 1, name: 'Ana Pérez' },
            course: { id: 2, title: 'NestJS desde cero' },
          },
        ],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Algún parámetro de consulta no es válido.',
  })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  @ApiForbiddenResponse({
    description: 'El rol no puede consultar matrículas.',
  })
  findAll(@Query() query: EnrollmentsQueryDto) {
    return this.enrollmentsService.findAll(query);
  }

  @Get('students/:studentId/enrollments')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consultar matrículas asociadas a un estudiante.' })
  @ApiParam({ name: 'studentId', type: Number, example: 1 })
  @ApiOkResponse({
    description: 'Matrículas del estudiante.',
    type: [EnrollmentResponseDto],
    schema: {
      example: [
        {
          id: 1,
          student: { id: 1, name: 'Ana Pérez' },
          course: { id: 2, title: 'NestJS desde cero' },
        },
      ],
    },
  })
  @ApiBadRequestResponse({ description: 'El identificador no es un entero.' })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  @ApiForbiddenResponse({
    description: 'El rol no puede consultar matrículas.',
  })
  @ApiNotFoundResponse({ description: 'El estudiante no existe.' })
  findByStudent(@Param('studentId', ParseIntPipe) studentId: number) {
    return this.enrollmentsService.findByStudent(studentId);
  }

  @Get('courses/:courseId/enrollments')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consultar matrículas asociadas a un curso.' })
  @ApiParam({ name: 'courseId', type: Number, example: 2 })
  @ApiOkResponse({
    description: 'Matrículas del curso.',
    type: [EnrollmentResponseDto],
    schema: {
      example: [
        {
          id: 1,
          student: { id: 1, name: 'Ana Pérez' },
          course: { id: 2, title: 'NestJS desde cero' },
        },
      ],
    },
  })
  @ApiBadRequestResponse({ description: 'El identificador no es un entero.' })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  @ApiForbiddenResponse({
    description: 'El rol no puede consultar matrículas.',
  })
  @ApiNotFoundResponse({ description: 'El curso no existe.' })
  findByCourse(@Param('courseId', ParseIntPipe) courseId: number) {
    return this.enrollmentsService.findByCourse(courseId);
  }

  @Delete('enrollments/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Cancelar una matrícula (administrador o docente).',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({
    description: 'Matrícula cancelada.',
    schema: { example: { message: 'Matrícula cancelada con éxito' } },
  })
  @ApiBadRequestResponse({ description: 'El identificador no es un entero.' })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  @ApiForbiddenResponse({ description: 'El rol no puede cancelar matrículas.' })
  @ApiNotFoundResponse({ description: 'La matrícula no existe.' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.enrollmentsService.remove(id);
  }
}
