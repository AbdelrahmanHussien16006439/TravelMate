import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ListMyFlightsQueryDto } from './list-my-flights-query.dto';

describe('ListMyFlightsQueryDto', () => {
  it('accepts supported status and numeric page values', async () => {
    const dto = plainToInstance(ListMyFlightsQueryDto, { status: 'scheduled', page: '2' });
    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.page).toBe(2);
  });

  it('rejects unsupported flight statuses', async () => {
    const dto = plainToInstance(ListMyFlightsQueryDto, { status: 'active' });
    const errors = await validate(dto);
    expect(errors.map((error) => error.property)).toContain('status');
  });
});
