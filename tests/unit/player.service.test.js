jest.mock('../../src/services/session.service', () => ({
  findOrFail: jest.fn(),
}));
jest.mock('../../src/repositories/player.repository', () => ({
  findSeat: jest.fn(),
  findAllSeats: jest.fn(),
  create: jest.fn(),
  findAllBySession: jest.fn(),
}));

const sessionService = require('../../src/services/session.service');
const playerRepository = require('../../src/repositories/player.repository');
const service = require('../../src/services/player.service');

beforeEach(() => {
  jest.clearAllMocks();
  sessionService.findOrFail.mockResolvedValue({ session_id: 10, status: 'WAITING' });
  playerRepository.findSeat.mockResolvedValue(null);
  playerRepository.findAllSeats.mockResolvedValue([]);
});

test('seats a new player in the first available color', async () => {
  playerRepository.create.mockResolvedValue({ player_id: 4, avatar_color: 'RED' });

  await expect(service.joinOrRejoin('123456', { nickname: 'Rae' }, { user_id: 8 }))
    .resolves.toMatchObject({ isRejoin: false, player: { avatar_color: 'RED' } });

  expect(playerRepository.create).toHaveBeenCalledWith(expect.objectContaining({
    session_id: 10,
    user_id: 8,
    nickname: 'Rae',
    avatar_color: 'RED',
    position: 1,
    score: 0,
  }));
});

test('allows an existing player to rejoin after the game starts', async () => {
  const player = { player_id: 4 };
  sessionService.findOrFail.mockResolvedValue({ session_id: 10, status: 'RUNNING' });
  playerRepository.findSeat.mockResolvedValue(player);

  await expect(service.joinOrRejoin('123456', { nickname: 'Rae' }, { user_id: 8 }))
    .resolves.toEqual({ player, isRejoin: true });
  expect(playerRepository.create).not.toHaveBeenCalled();
});

test('rejects a new player after a game has started', async () => {
  sessionService.findOrFail.mockResolvedValue({ session_id: 10, status: 'RUNNING' });
  await expect(service.joinOrRejoin('123456', { nickname: 'Rae' }, { user_id: 8 }))
    .rejects.toMatchObject({ status: 409, code: 'SESSION_NOT_JOINABLE' });
});

test('rejects a fifth player when all seats are occupied', async () => {
  playerRepository.findAllSeats.mockResolvedValue([
    { avatar_color: 'RED' }, { avatar_color: 'BLUE' },
    { avatar_color: 'GREEN' }, { avatar_color: 'YELLOW' },
  ]);
  await expect(service.joinOrRejoin('123456', { nickname: 'Rae' }, { user_id: 8 }))
    .rejects.toMatchObject({ status: 409, code: 'SESSION_FULL' });
});
