import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

/** Admin airline directory filters (GEN-05). */
export class ListAirlinesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'Cairo', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;
}
