import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class FilterStudentDto {
  @ApiPropertyOptional({ example: 'Ingeniería de Sistemas' })
  @IsOptional()
  @IsString()
  career?: string;

  @ApiPropertyOptional({ example: '4' })
  @IsOptional()
  @IsString()
  semester?: string;

  @ApiPropertyOptional({ example: 'true', description: 'Filtra por estado activo.' })
  @IsOptional()
  @IsString()
  isActive?: string;
}
