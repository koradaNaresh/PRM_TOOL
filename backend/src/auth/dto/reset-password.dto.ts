import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty()
  @IsEmail()
  @MaxLength(320)
  email!: string;

  @ApiProperty({ description: 'The one-time token delivered by the configured email service.' })
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{64}$/)
  token!: string;

  @ApiProperty()
  @IsString()
  @MinLength(12)
  @MaxLength(72)
  newPassword!: string;
}
