jest.mock('../../src/models', () => ({
  sequelize: { transaction: jest.fn() },
}));
jest.mock('../../src/repositories/session.repository', () => ({
  findByCode: jest.fn(),
  findById: jest.fn(),
  findExpiredSessionIds: jest.fn(),
  update: jest.fn(),
}));
jest.mock('../../src/repositories/player.repository', () => ({
  findSeat: jest.fn(),
  findByIdAndSession: jest.fn(),
  findAllSeats: jest.fn(),
  countFinished: jest.fn(),
}));
jest.mock('../../src/repositories/question.repository', () => ({
  findAtPosition: jest.fn(),
}));
jest.mock('../../src/repositories/answer.repository', () => ({
  findByIdAndQuestion: jest.fn(),
}));
jest.mock('../../src/repositories/turn.repository', () => ({
  findPending: jest.fn(),
  countBySession: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
}));
jest.mock('../../src/repositories/player-answer.repository', () => ({
  findByPlayerAndQuestion: jest.fn(),
}));
jest.mock('../../src/repositories/board.repository', () => ({
  findTile: jest.fn(),
}));
jest.mock('../../src/services/session.service', () => ({
  ACTIVE_STATUSES: ['RUNNING'],
}));

const { sequelize } = require('../../src/models');
const sessionRepository = require('../../src/repositories/session.repository');
const playerRepository = require('../../src/repositories/player.repository');
const questionRepository = require('../../src/repositories/question.repository');
const turnRepository = require('../../src/repositories/turn.repository');
const playerAnswerRepository = require('../../src/repositories/player-answer.repository');
const boardRepository = require('../../src/repositories/board.repository');
const gameplayService = require('../../src/services/gameplay.service');
const timeoutWorker = require('../../src/services/gameplay-timeout-worker');

const transaction = { LOCK: { UPDATE: 'UPDATE' } };
let session;
let activePlayer;
let nextPlayer;

beforeEach(() => {
  jest.clearAllMocks();
  sequelize.transaction.mockImplementation((callback) => callback(transaction));
  session = {
    session_id: 1,
    status: 'RUNNING',
    question_set_id: 2,
    current_position: 2,
    active_player_id: 3,
    board_id: 8,
  };
  activePlayer = {
    player_id: 3,
    position: 10,
    finished_at: null,
    update: jest.fn(async function update(changes) {
      Object.assign(this, changes);
    }),
  };
  nextPlayer = {
    player_id: 4,
    position: 1,
    finished_at: null,
  };
  sessionRepository.findByCode.mockResolvedValue(session);
  sessionRepository.findById.mockResolvedValue(session);
  sessionRepository.update.mockImplementation(async (target, changes) => {
    Object.assign(target, changes);
    return target;
  });
  playerRepository.findSeat.mockResolvedValue(activePlayer);
  playerRepository.findByIdAndSession.mockImplementation(async (playerId) => (
    String(playerId) === '3' ? activePlayer : nextPlayer
  ));
  playerRepository.findAllSeats.mockResolvedValue([activePlayer, nextPlayer]);
  playerRepository.countFinished.mockResolvedValue(0);
  turnRepository.findPending.mockResolvedValue(null);
  turnRepository.countBySession.mockResolvedValue(0);
  turnRepository.create.mockImplementation(async (data) => ({ turn_id: 99, ...data }));
  turnRepository.update.mockResolvedValue();
  questionRepository.findAtPosition.mockResolvedValue({ question_id: 20 });
  playerAnswerRepository.findByPlayerAndQuestion.mockResolvedValue({ player_answer_id: 4 });
  boardRepository.findTile.mockResolvedValue(null);
});

test('rejects a non-current question before checking for duplicate answers', async () => {
  playerAnswerRepository.findByPlayerAndQuestion.mockResolvedValue(null);

  await expect(gameplayService.answer(
    '123456',
    { user_id: 5 },
    { question_id: 19, choice_id: 21 }
  )).rejects.toMatchObject({
    status: 409,
    code: 'NOT_CURRENT_QUESTION',
  });

  expect(playerAnswerRepository.findByPlayerAndQuestion).not.toHaveBeenCalled();
});

test('returns ALREADY_ANSWERED for a duplicate current-question answer', async () => {
  await expect(gameplayService.answer(
    '123456',
    { user_id: 5 },
    { question_id: 20, choice_id: 21 }
  )).rejects.toMatchObject({
    status: 409,
    code: 'ALREADY_ANSWERED',
  });
});

test('rejects gameplay requests for sessions in legacy PLAYING status', async () => {
  session.status = 'PLAYING';

  await expect(gameplayService.answer(
    '123456',
    { user_id: 5 },
    { question_id: 20, choice_id: 21 }
  )).rejects.toMatchObject({
    status: 409,
    code: 'GAME_NOT_RUNNING',
  });

  expect(playerRepository.findSeat).not.toHaveBeenCalled();
});

test('applies the unanswered-question penalty and advances after 15 seconds', async () => {
  const now = new Date('2026-12-08T10:00:20.000Z');
  const pending = {
    turn_id: 50,
    player_id: activePlayer.player_id,
    event_type: 'QUESTION',
    started_at: new Date(now.getTime() - 15_001),
  };
  turnRepository.findPending.mockResolvedValue(pending);
  session.question_started_at = pending.started_at;

  const action = await gameplayService.resolveExpiredAction(session, transaction, now);

  expect(activePlayer.position).toBe(7);
  expect(turnRepository.update).toHaveBeenCalledWith(
    pending,
    { event_amount: -3, ended_at: now },
    transaction
  );
  expect(action).toMatchObject({
    turn_id: 50,
    position: 7,
    active_player_id: nextPlayer.player_id,
    skipped: true,
  });
});

test('skips an unrolled turn after 10 seconds without moving the player', async () => {
  const now = new Date('2026-12-08T10:00:20.000Z');
  session.turn_started_at = new Date(now.getTime() - 10_001);
  const startedAt = session.turn_started_at;
  turnRepository.countBySession.mockResolvedValue(6);

  const action = await gameplayService.resolveExpiredAction(session, transaction, now);

  expect(turnRepository.create).toHaveBeenCalledWith({
    session_id: session.session_id,
    player_id: activePlayer.player_id,
    turn_number: 7,
    dice_result: null,
    event_type: 'NONE',
    started_at: startedAt,
    ended_at: now,
  }, transaction);
  expect(activePlayer.position).toBe(10);
  expect(action).toMatchObject({
    position: 10,
    active_player_id: nextPlayer.player_id,
    skipped: true,
  });
});

test('sweeps overdue sessions under a row lock using persisted deadlines', async () => {
  const now = new Date('2026-12-08T10:00:20.000Z');
  sessionRepository.findExpiredSessionIds.mockResolvedValue([{ session_id: 1 }]);
  const resolveExpiredAction = jest.spyOn(gameplayService, 'resolveExpiredAction')
    .mockResolvedValue({ skipped: true });

  const resolved = await timeoutWorker.sweepExpiredSessions(now);

  expect(sessionRepository.findExpiredSessionIds).toHaveBeenCalledWith(
    new Date(now.getTime() - 10_000),
    new Date(now.getTime() - 15_000)
  );
  expect(sessionRepository.findById).toHaveBeenCalledWith(1, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  expect(resolveExpiredAction).toHaveBeenCalledWith(session, transaction, now);
  resolveExpiredAction.mockRestore();
  expect(resolved).toBe(1);
});

test('starts with an immediate sweep and stops its recurring timer', () => {
  jest.useFakeTimers();
  sessionRepository.findExpiredSessionIds.mockResolvedValue([]);

  try {
    timeoutWorker.start();

    expect(sessionRepository.findExpiredSessionIds).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(1);
  } finally {
    timeoutWorker.stop();
    jest.useRealTimers();
  }
});
