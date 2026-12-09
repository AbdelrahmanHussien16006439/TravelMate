import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ListAirlinesQueryDto } from './list-airlines-query.dto';

describe('ListAirlinesQueryDto', () => {
  it('converts the page parameter and rejects invalid pagination or long search terms', async () => {
    const dto = plainToInstance(ListAirlinesQueryDto, { page: '0', q: 'a'.repeat(101) });
    const errors = await validate(dto);
    expect(errors.map((error) => error.property)).toEqual(expect.arrayContaining(['page', 'q']));
  });
});
