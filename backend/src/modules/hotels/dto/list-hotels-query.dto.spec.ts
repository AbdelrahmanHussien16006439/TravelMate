import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ListHotelsQueryDto } from './list-hotels-query.dto';

describe('ListHotelsQueryDto', () => {
  it('converts page values and rejects invalid pagination or long search terms', async () => {
    const dto = plainToInstance(ListHotelsQueryDto, {
      page: '0',
      q: 'a'.repeat(101),
    });

    const errors = await validate(dto);
    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['page', 'q']),
    );
  });

  it('accepts a valid search term and page number', async () => {
    const dto = plainToInstance(ListHotelsQueryDto, { page: '2', q: 'Nile' });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.page).toBe(2);
  });
});
