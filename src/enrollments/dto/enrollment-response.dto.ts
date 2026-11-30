import { ApiProperty } from '@nestjs/swagger';
import { CourseResponseDto } from '../../courses/dto/course-response.dto.js';
import { StudentResponseDto } from '../../students/dto/student-response.dto.js';

export class EnrollmentResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ type: StudentResponseDto })
  student: StudentResponseDto;

  @ApiProperty({ type: CourseResponseDto })
  course: CourseResponseDto;
}
