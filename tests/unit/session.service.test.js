jest.mock('../../src/repositories/session.repository', () => ({
  findByCode: jest.fn(),
  update: jest.fn(),
}));
jest.mock('../../src/repositories/question-set.repository', () => ({}));
jest.mock('../../src/repositories/board.repository', () => ({}));
jest.mock('../../src/repositories/player.repository', () => ({}));
jest.mock('../../src/repositories/question.repository', () => ({}));

const sessionRepository = require('../../src/repositories/session.repository');
const sessionService = require('../../src/services/session.service');

beforeEach(() => {
  jest.clearAllMocks();
  sessionRepository.findByCode.mockResolvedValue({
    session_id: 1,
    host_id: 7,
    question_set_id: 2,
    status: 'PLAYING',
    current_position: 1,
  });
});

test('rejects sequential question advancement for legacy PLAYING sessions', async () => {
  await expect(sessionService.changeStatus(
    '123456',
    { current_position: 2 },
    { host_id: 7 }
  )).rejects.toMatchObject({
    status: 409,
    code: 'GAME_NOT_RUNNING',
  });

  expect(sessionRepository.update).not.toHaveBeenCalled();
});
