import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { StudentsService } from './students.service.js';
import { CreateStudentDto } from './dto/create-student.dto.js';
import { UpdateStudentDto } from './dto/update-student.dto.js';
import { FilterStudentDto } from './dto/filter-student.dto.js';
import { StudentResponseDto } from './dto/student-response.dto.js';
import { ParseStatusPipe } from './pipes/parse-status.pipe.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/user-role.enum.js';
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

@Controller({ path: 'students', version: '1' })
@ApiTags('Estudiantes')
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Post()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Registrar un estudiante (solo administrador).' })
  @ApiBody({ type: CreateStudentDto })
  @ApiCreatedResponse({
    description: 'Estudiante registrado.',
    type: StudentResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'El cuerpo no cumple la validación del DTO.',
  })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  @ApiForbiddenResponse({
    description: 'Solo un administrador puede registrar estudiantes.',
  })
  create(@Body() createStudentDto: CreateStudentDto) {
    return this.studentsService.create(createStudentDto);
  }

  @Get()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Listar y filtrar estudiantes (administrador o docente).',
  })
  @ApiQuery({
    name: 'career',
    required: false,
    type: String,
    example: 'Ingeniería de Sistemas',
  })
  @ApiQuery({ name: 'semester', required: false, type: String, example: '4' })
  @ApiQuery({
    name: 'isActive',
    required: false,
    type: String,
    example: 'true',
    description: 'Filtra por estado; enviar true o false.',
  })
  @ApiOkResponse({
    description: 'Lista de estudiantes.',
    type: [StudentResponseDto],
  })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  @ApiForbiddenResponse({
    description: 'El rol no puede consultar estudiantes.',
  })
  findAll(@Query() filters: FilterStudentDto) {
    return this.studentsService.findAll(filters);
  }

  @Get(':id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener un estudiante por identificador.' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({
    description: 'Estudiante encontrado.',
    type: StudentResponseDto,
  })
  @ApiBadRequestResponse({ description: 'El identificador no es un entero.' })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  @ApiForbiddenResponse({
    description: 'El rol no puede consultar estudiantes.',
  })
  @ApiNotFoundResponse({ description: 'El estudiante no existe.' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.studentsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Actualizar los datos de un estudiante (solo administrador).',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiBody({ type: UpdateStudentDto })
  @ApiOkResponse({
    description: 'Estudiante actualizado.',
    type: StudentResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'El identificador o el cuerpo no son válidos.',
  })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  @ApiForbiddenResponse({
    description: 'Solo un administrador puede modificar estudiantes.',
  })
  @ApiNotFoundResponse({ description: 'El estudiante no existe.' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateStudentDto: UpdateStudentDto,
  ) {
    return this.studentsService.update(id, updateStudentDto);
  }

  @Patch(':id/status')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Cambiar el estado activo de un estudiante (solo administrador).',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiBody({
    schema: {
      type: 'object',
      properties: { isActive: { type: 'boolean', example: false } },
      required: ['isActive'],
    },
  })
  @ApiOkResponse({
    description: 'Estado actualizado.',
    type: StudentResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'El estado o el identificador no son válidos.',
  })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  @ApiForbiddenResponse({
    description: 'Solo un administrador puede cambiar estados.',
  })
  @ApiNotFoundResponse({ description: 'El estudiante no existe.' })
  changeStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body('isActive', ParseStatusPipe) isActive: boolean,
  ) {
    return this.studentsService.changeStatus(id, isActive);
  }

  @Delete(':id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Eliminar un estudiante activo (solo administrador).',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({
    description: 'Estudiante eliminado.',
    schema: { example: { message: 'Estudiante eliminado con éxito' } },
  })
  @ApiBadRequestResponse({
    description: 'No se permite eliminar un estudiante inactivo.',
  })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  @ApiForbiddenResponse({
    description: 'Solo un administrador puede eliminar estudiantes.',
  })
  @ApiNotFoundResponse({ description: 'El estudiante no existe.' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.studentsService.remove(id);
  }
}
