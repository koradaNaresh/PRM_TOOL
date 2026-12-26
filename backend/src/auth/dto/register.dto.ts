import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @ApiProperty()
  @IsEmail()
  @MaxLength(320)
  email!: string;

  @ApiProperty()
  @IsString()
  @MinLength(12)
  @MaxLength(72)
  password!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  organization!: string;

  @ApiPropertyOptional({ enum: ['B2B', 'B2C'] })
  @IsOptional()
  @IsIn(['B2B', 'B2C'])
  buyerSegment?: 'B2B' | 'B2C';
}
