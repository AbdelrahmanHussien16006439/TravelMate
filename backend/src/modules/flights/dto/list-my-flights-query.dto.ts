import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { FlightStatus } from '../flights.constants';

/** Airline moderator's own flight list filters (GEN-05). */
export class ListMyFlightsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: FlightStatus })
  @IsOptional()
  @IsEnum(FlightStatus)
  status?: FlightStatus;
}
