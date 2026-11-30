import { ApiProperty } from '@nestjs/swagger';

export class StudentResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Ana Pérez' })
  name: string;

  @ApiProperty({ example: 'ana@example.com' })
  email: string;

  @ApiProperty({ example: 20 })
  age: number;

  @ApiProperty({ example: 'Ingeniería de Sistemas' })
  career: string;

  @ApiProperty({ example: 4, minimum: 1, maximum: 10 })
  semester: number;

  @ApiProperty({ example: true })
  isActive: boolean;
}
