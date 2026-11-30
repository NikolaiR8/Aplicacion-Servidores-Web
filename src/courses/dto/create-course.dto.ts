import { IsIn, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCourseDto {
  @ApiProperty({
    example: 'NestJS desde cero',
    description: 'Nombre del curso.',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    example: 'beginner',
    enum: ['beginner', 'intermediate', 'advanced'],
    description: 'Nivel del curso.',
  })
  @IsString()
  @IsIn(['beginner', 'intermediate', 'advanced'])
  level: string;
}
