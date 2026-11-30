import { IsEnum } from 'class-validator';
import { UserRole } from '../user-role.enum.js';
import { ApiProperty } from '@nestjs/swagger';

export class SetRoleDto {
  @ApiProperty({ enum: UserRole, example: UserRole.TEACHER })
  @IsEnum(UserRole)
  role: UserRole;
}
