import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class CreateAirlineDto {
  @ApiProperty({ example: 'Cairo Air' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'CA', description: 'Two or three letters' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[A-Za-z]{2,3}$/, { message: 'code must be 2 or 3 letters' })
  code: string;
}
