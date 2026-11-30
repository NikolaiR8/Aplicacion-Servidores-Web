import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({
    example: 'ana@example.com',
    description: 'Se normaliza a minúsculas.',
  })
  @IsEmail(
    {},
    { message: 'El correo electrónico ingresado no tiene un formato válido' },
  )
  @IsNotEmpty({ message: 'El correo electrónico es obligatorio' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email: string;

  @ApiProperty({ example: 'PasswordSegura123!', minLength: 8 })
  @IsString({ message: 'La contraseña debe ser una cadena de texto' })
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  password: string;
}
