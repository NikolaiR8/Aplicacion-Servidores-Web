import { ApiProperty } from '@nestjs/swagger';

export class UserResponseDto {
  @ApiProperty({ example: 1 })
  id: number;
  @ApiProperty({ example: 'ana@example.com' })
  email: string;
  @ApiProperty({
    example: '2026-01-15T10:30:00.000Z',
    type: String,
    format: 'date-time',
  })
  createdAt: Date;
  @ApiProperty({ enum: ['admin', 'teacher', 'student'], example: 'student' })
  role: 'admin' | 'teacher' | 'student';
}
