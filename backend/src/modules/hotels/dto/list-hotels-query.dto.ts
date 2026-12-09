import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

/** Admin hotel directory filters (GEN-05). */
export class ListHotelsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'Nile View', maxLength: 100 })
  @IsOptional()
  @IsString({ message: 'q must be a string' })
  @MaxLength(100, { message: 'q must be at most 100 characters' })
  q?: string;
}
