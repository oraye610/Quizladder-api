jest.mock('../../src/repositories/session.repository', () => ({
  findByCode: jest.fn(),
  update: jest.fn(),
}));
jest.mock('../../src/repositories/question-set.repository', () => ({}));
jest.mock('../../src/repositories/board.repository', () => ({}));
jest.mock('../../src/repositories/player.repository', () => ({
  countBySession: jest.fn(),
  countFinished: jest.fn(),
  findAllSeats: jest.fn(),
}));
jest.mock('../../src/repositories/question.repository', () => ({
  countBySet: jest.fn(),
}));

const sessionRepository = require('../../src/repositories/session.repository');
const playerRepository = require('../../src/repositories/player.repository');
const questionRepository = require('../../src/repositories/question.repository');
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
  sessionRepository.update.mockImplementation(async (session, changes) => (
    Object.assign(session, changes)
  ));
  playerRepository.countBySession.mockResolvedValue(2);
  playerRepository.countFinished.mockResolvedValue(0);
  playerRepository.findAllSeats.mockResolvedValue([
    { player_id: 3 },
    { player_id: 4 },
  ]);
  questionRepository.countBySet.mockResolvedValue(3);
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

test('rejects a host who does not own the session', async () => {
  await expect(sessionService.changeStatus(
    '123456',
    { status: 'FINISHED' },
    { host_id: 8, role: 'HOST' }
  )).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
});

test('starting RUNNING initializes question and turn state', async () => {
  const waiting = {
    session_id: 2,
    host_id: 7,
    question_set_id: 3,
    status: 'WAITING',
    current_position: null,
  };
  sessionRepository.findByCode.mockResolvedValue(waiting);

  await sessionService.changeStatus('654321', { status: 'RUNNING' }, { host_id: 7 });

  expect(sessionRepository.update).toHaveBeenCalledWith(waiting, expect.objectContaining({
    status: 'RUNNING',
    current_position: 1,
    active_player_id: 3,
  }));
  expect(waiting.question_started_at).toBeInstanceOf(Date);
});

test('refuses to start without enough players', async () => {
  const waiting = {
    session_id: 2,
    host_id: 7,
    question_set_id: 3,
    status: 'WAITING',
    current_position: null,
  };
  sessionRepository.findByCode.mockResolvedValue(waiting);
  playerRepository.countBySession.mockResolvedValue(1);

  await expect(sessionService.changeStatus(
    '654321',
    { status: 'RUNNING' },
    { host_id: 7 }
  )).rejects.toMatchObject({ status: 409, code: 'NOT_ENOUGH_PLAYERS' });
});

test('rejects skipped and exhausted question positions', async () => {
  const running = {
    session_id: 1,
    host_id: 7,
    question_set_id: 2,
    status: 'RUNNING',
    current_position: 1,
  };
  sessionRepository.findByCode.mockResolvedValue(running);

  await expect(sessionService.changeStatus(
    '123456',
    { current_position: 3 },
    { host_id: 7 }
  )).rejects.toMatchObject({ status: 409, code: 'NOT_NEXT_QUESTION' });

  running.current_position = 3;
  await expect(sessionService.changeStatus(
    '123456',
    { current_position: 4 },
    { host_id: 7 }
  )).rejects.toMatchObject({ status: 409, code: 'NO_MORE_QUESTIONS' });
});
