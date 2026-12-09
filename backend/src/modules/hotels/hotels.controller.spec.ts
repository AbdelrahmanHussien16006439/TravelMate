import { ListHotelReviewsQueryDto } from '../reviews/dto/list-hotel-reviews-query.dto';
import { HotelsService } from './hotels.service';
import { HotelsController } from './hotels.controller';
import { ListHotelsQueryDto } from './dto/list-hotels-query.dto';
import type { JwtUser } from '../../common/interfaces/jwt-user.interface';

describe('HotelsController task 2 endpoints', () => {
  it('delegates the admin hotel directory query', async () => {
    const page = { data: [], page: 1, limit: 10, total: 0, totalPages: 0 };
    const hotelsService = { list: jest.fn().mockResolvedValue(page) };
    const controller = new HotelsController(hotelsService as unknown as HotelsService);
    const query = new ListHotelsQueryDto();
    query.q = 'Nile';

    await expect(controller.list(query)).resolves.toBe(page);
    expect(hotelsService.list).toHaveBeenCalledWith(query);
  });

  it('delegates owned moderator room listing with inactive rooms included by the service', async () => {
    const rooms = [{ name: 'Inactive', isActive: false }];
    const hotelsService = { listRooms: jest.fn().mockResolvedValue(rooms) };
    const controller = new HotelsController(hotelsService as unknown as HotelsService);
    const user = { providerId: '64b000000000000000000001' } as JwtUser;

    await expect(controller.listRooms(user.providerId!, user)).resolves.toBe(rooms);
    expect(hotelsService.listRooms).toHaveBeenCalledWith(user.providerId, user);
  });
});

describe('HotelsController hotel details integration', () => {
  it('returns the public hotel profile with Member 6 rating aggregate and visible reviews', async () => {
    const reviewPage = {
      averageRating: 4.5,
      ratingsCount: 2,
      data: [{ id: 'review-id', rating: 5, text: 'Great' }],
      page: 1,
      limit: 10,
      total: 2,
      totalPages: 1,
    };
    const hotelDetails = {
      id: 'hotel-id',
      name: 'Nile View',
      averageRating: 4.5,
      ratingsCount: 2,
      reviews: reviewPage,
    };
    const hotelService = { findHotelDetails: jest.fn().mockResolvedValue(hotelDetails) };
    const controller = new HotelsController(hotelService as unknown as HotelsService);

    const result = await controller.get('hotel-id', new ListHotelReviewsQueryDto());

    expect(hotelService.findHotelDetails).toHaveBeenCalledWith(
      'hotel-id',
      expect.any(ListHotelReviewsQueryDto),
    );
    expect(result).toEqual(hotelDetails);
  });
});
