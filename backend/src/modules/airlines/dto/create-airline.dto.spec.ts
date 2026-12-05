import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateAirlineDto } from './create-airline.dto';

describe('CreateAirlineDto', () => {
  it.each(['CA', 'ABC', 'ca'])('accepts a two or three letter airline code: %s', async (code) => {
    const dto = plainToInstance(CreateAirlineDto, { name: 'Example Air', code });
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it.each(['A', 'ABCD', 'A1', ''])('rejects an invalid airline code: %s', async (code) => {
    const dto = plainToInstance(CreateAirlineDto, { name: 'Example Air', code });
    const errors = await validate(dto);
    const codeError = errors.find((error) => error.property === 'code');
    expect(codeError?.constraints?.matches).toBe('code must be 2 or 3 letters');
  });
});
