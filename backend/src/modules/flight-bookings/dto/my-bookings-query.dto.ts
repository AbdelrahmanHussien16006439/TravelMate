import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class MyBookingsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ['upcoming', 'past', 'cancelled'], example: 'upcoming' })
  @IsOptional()
  @IsIn(['upcoming', 'past', 'cancelled'], {
    message: 'group must be upcoming, past, or cancelled',
  })
  group?: 'upcoming' | 'past' | 'cancelled';
}

/** FLT-29: standard pagination for an airline moderator's flight bookings. */
export class ModeratorBookingsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ['confirmed', 'cancelled'] })
  @IsOptional()
  @IsIn(['confirmed', 'cancelled'], {
    message: 'status must be confirmed or cancelled',
  })
  status?: 'confirmed' | 'cancelled';

  @ApiPropertyOptional({ example: 'Taylor Passenger', maxLength: 100 })
  @IsOptional()
  @IsString({ message: 'q must be a string' })
  @MaxLength(100, { message: 'q must be at most 100 characters' })
  q?: string;
}
