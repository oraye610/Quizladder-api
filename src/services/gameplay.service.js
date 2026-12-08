'use strict';

const crypto = require('crypto');
const { sequelize } = require('../models');
const sessionRepository = require('../repositories/session.repository');
const playerRepository = require('../repositories/player.repository');
const questionRepository = require('../repositories/question.repository');
const answerRepository = require('../repositories/answer.repository');
const turnRepository = require('../repositories/turn.repository');
const playerAnswerRepository = require('../repositories/player-answer.repository');
const boardRepository = require('../repositories/board.repository');
const sessionService = require('./session.service');
const { pointsFor, bouncedPosition, ANSWER_LIMIT_MS } = require('../utils/gameplay');
const { badRequest, conflict, forbidden, notFound } = require('../errors/app-error');

const TURN_LIMIT_MS = 10_000;

function assertRunning(session) {
  if (!sessionService.ACTIVE_STATUSES.includes(session.status)) {
    throw conflict('GAME_NOT_RUNNING', 'The game is not running.');
  }
}

async function findSeatedPlayer(session, userId, transaction, lock) {
  const player = await playerRepository.findSeat(
    session.session_id,
    userId,
    transaction,
    lock
  );
  if (!player) throw forbidden('Join this game before taking a turn.');
  return player;
}

async function applyTileEffect(boardId, position, transaction) {
  const tile = await boardRepository.findTile(boardId, position, transaction);
  if (tile && (tile.tile_type === 'SNAKE' || tile.tile_type === 'LADDER')) {
    return tile.destination_tile;
  }
  return position;
}

async function completePlayer(session, player, transaction) {
  if (player.finished_at || player.position !== 100) return;
  const finishPosition = await playerRepository.countFinished(session.session_id, transaction) + 1;
  await player.update({
    finished_at: new Date(),
    finish_position: finishPosition,
  }, { transaction });
}

async function advanceTurn(session, currentPlayer, transaction) {
  const players = await playerRepository.findAllSeats(session.session_id, transaction);
  const index = players.findIndex((player) => String(player.player_id) === String(currentPlayer.player_id));
  const next = Array.from({ length: players.length }, (_, offset) => players[(index + offset + 1) % players.length])
    .find((player) => !player.finished_at);

  if (!next) {
    await sessionRepository.update(session, {
      status: 'FINISHED',
      finished_at: new Date(),
      active_player_id: null,
      turn_started_at: null,
      question_started_at: null,
    }, transaction);
    return null;
  }

  const now = new Date();
  await sessionRepository.update(session, {
    active_player_id: next.player_id,
    turn_started_at: now,
    question_started_at: null,
  }, transaction);
  return next.player_id;
}

async function resolveExpiredAction(session, transaction, now = new Date()) {
  if (session.status !== 'RUNNING') return null;

  const pending = await turnRepository.findPending(
    session.session_id,
    transaction,
    transaction.LOCK.UPDATE
  );
  if (pending) {
    if (pending.event_type !== 'QUESTION') return null;

    const startedAt = session.question_started_at || pending.started_at;
    if (!startedAt || now.getTime() - new Date(startedAt).getTime() <= ANSWER_LIMIT_MS) {
      return null;
    }

    if (String(session.active_player_id) !== String(pending.player_id)) {
      throw new Error('The pending question player is not the active player.');
    }

    const player = await playerRepository.findByIdAndSession(
      pending.player_id,
      session.session_id,
      transaction,
      transaction.LOCK.UPDATE
    );
    if (!player) throw new Error('The pending question player has no seat in the session.');

    const position = Math.max(1, player.position - 3);
    const resolvedPosition = await applyTileEffect(session.board_id, position, transaction);
    await player.update({ position: resolvedPosition }, { transaction });
    await completePlayer(session, player, transaction);
    await turnRepository.update(pending, { event_amount: -3, ended_at: now }, transaction);
    const activePlayerId = await advanceTurn(session, player, transaction);

    return {
      turn_id: pending.turn_id,
      dice_result: null,
      position: player.position,
      event_type: 'NONE',
      active_player_id: activePlayerId,
      skipped: true,
    };
  }

  if (!session.turn_started_at || now.getTime() - new Date(session.turn_started_at).getTime() <= TURN_LIMIT_MS) {
    return null;
  }

  const player = await playerRepository.findByIdAndSession(
    session.active_player_id,
    session.session_id,
    transaction,
    transaction.LOCK.UPDATE
  );
  if (!player) throw new Error('The active player has no seat in the session.');

  const turnNumber = await turnRepository.countBySession(session.session_id, transaction) + 1;
  const skippedTurn = await turnRepository.create({
    session_id: session.session_id,
    player_id: player.player_id,
    turn_number: turnNumber,
    dice_result: null,
    event_type: 'NONE',
    started_at: session.turn_started_at,
    ended_at: now,
  }, transaction);
  const activePlayerId = await advanceTurn(session, player, transaction);

  return {
    turn_id: skippedTurn.turn_id,
    dice_result: null,
    position: player.position,
    event_type: 'NONE',
    active_player_id: activePlayerId,
    skipped: true,
  };
}

async function getCurrentQuestion(session, player, transaction) {
  const pendingTurn = await turnRepository.findPending(session.session_id, transaction);
  let question;
  if (pendingTurn && pendingTurn.event_type === 'QUESTION') {
    if (String(pendingTurn.player_id) !== String(player.player_id)) {
      throw forbidden('Only the player who landed on the question event may answer it.');
    }
    question = await questionRepository.findById(pendingTurn.question_id, {
      includeChoices: true,
      transaction,
    });
  } else {
    question = await questionRepository.findAtPosition(
      session.question_set_id,
      session.current_position || 1,
      transaction
    );
  }
  if (!question) throw conflict('NO_MORE_QUESTIONS', 'There are no questions available.');
  return question;
}

function questionToJson(question) {
  return {
    question_id: question.question_id,
    question_text: question.question_text,
    choices: (question.choices || [])
      .slice()
      .sort((a, b) => a.choice_index - b.choice_index)
      .map((choice) => ({
        choice_id: choice.answer_id,
        answer_text: choice.answer_text,
      })),
  };
}

async function getQuestion(code, user) {
  const session = await sessionService.findOrFail(code);
  assertRunning(session);
  const player = await findSeatedPlayer(session, user.user_id);
  const question = await getCurrentQuestion(session, player);
  return questionToJson(question);
}

async function getNextUnansweredQuestion(session, player, transaction) {
  const questions = await questionRepository.findAllForSet(
    session.question_set_id,
    transaction
  );
  const answeredIds = new Set(
    await playerAnswerRepository.findQuestionIdsByPlayer(player.player_id, transaction)
  );
  return questions.find((question) => !answeredIds.has(String(question.question_id))) || null;
}

async function roll(code, user) {
  return sequelize.transaction(async (transaction) => {
    const session = await sessionRepository.findByCode(code, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!session) throw notFound('SESSION_NOT_FOUND', 'Session not found.');
    assertRunning(session);

    const player = await findSeatedPlayer(session, user.user_id, transaction, transaction.LOCK.UPDATE);
    if (String(session.active_player_id) !== String(player.player_id)) {
      throw forbidden('It is not your turn.');
    }
    if (player.finished_at) throw conflict('PLAYER_FINISHED', 'Finished players cannot take another turn.');

    const now = new Date();
    const expiredAction = await resolveExpiredAction(session, transaction, now);
    if (expiredAction) return expiredAction;

    const pending = await turnRepository.findPending(session.session_id, transaction, transaction.LOCK.UPDATE);
    if (pending) {
      throw conflict('EVENT_PENDING', 'Resolve the current event before rolling again.');
    }

    const turnNumber = await turnRepository.countBySession(session.session_id, transaction) + 1;
    const diceResult = crypto.randomInt(1, 7);
    const landedPosition = bouncedPosition(player.position, diceResult);
    const tile = await boardRepository.findTile(session.board_id, landedPosition, transaction);
    let eventType = 'NONE';
    let question = null;
    let availableTargets = [];
    if (tile && tile.tile_type === 'EVENT') {
      if (Math.random() < 0.5) {
        question = await getNextUnansweredQuestion(session, player, transaction);
        if (question) eventType = 'QUESTION';
      } else {
        availableTargets = (await playerRepository.findAllSeats(session.session_id, transaction))
          .filter((other) => String(other.player_id) !== String(player.player_id) && !other.finished_at);
        if (availableTargets.length) eventType = 'PUNISHMENT';
      }
    }

    if (eventType === 'NONE') {
      const position = await applyTileEffect(session.board_id, landedPosition, transaction);
      await player.update({ position }, { transaction });
      await completePlayer(session, player, transaction);
    }

    const turn = await turnRepository.create({
      session_id: session.session_id,
      player_id: player.player_id,
      turn_number: turnNumber,
      dice_result: diceResult,
      event_type: eventType,
      question_id: question ? question.question_id : null,
      started_at: now,
      ended_at: eventType === 'NONE' ? now : null,
    }, transaction);

    let activePlayerId = player.player_id;
    if (eventType === 'QUESTION') {
      await sessionRepository.update(session, { question_started_at: now }, transaction);
    } else if (eventType === 'PUNISHMENT') {
      await sessionRepository.update(session, { question_started_at: null }, transaction);
    } else {
      activePlayerId = await advanceTurn(session, player, transaction);
    }

    return {
      turn_id: turn.turn_id,
      dice_result: diceResult,
      position: player.position,
      event_type: eventType,
      active_player_id: activePlayerId,
    };
  });
}

async function answer(code, user, data) {
  return sequelize.transaction(async (transaction) => {
    const session = await sessionRepository.findByCode(code, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!session) throw notFound('SESSION_NOT_FOUND', 'Session not found.');
    assertRunning(session);

    const player = await findSeatedPlayer(session, user.user_id, transaction, transaction.LOCK.UPDATE);
    const pendingTurn = await turnRepository.findPending(session.session_id, transaction, transaction.LOCK.UPDATE);
    if (pendingTurn && pendingTurn.event_type === 'PUNISHMENT') {
      throw conflict('EVENT_PENDING', 'Resolve the punishment before answering a question.');
    }
    if (pendingTurn && String(pendingTurn.player_id) !== String(player.player_id)) {
      throw forbidden('Only the active player may answer this question.');
    }
    const isEventQuestion = pendingTurn && pendingTurn.event_type === 'QUESTION';
    const question = isEventQuestion
      ? await questionRepository.findByIdAndSet(pendingTurn.question_id, session.question_set_id, transaction)
      : await questionRepository.findAtPosition(
        session.question_set_id,
        session.current_position || 1,
        transaction
      );
    if (
      !question ||
      String(question.question_id) !== String(data.question_id) ||
      (isEventQuestion && String(question.question_id) !== String(pendingTurn.question_id))
    ) {
      throw conflict('NOT_CURRENT_QUESTION', 'That is not the current question.');
    }

    const alreadyAnswered = await playerAnswerRepository.findByPlayerAndQuestion(
      player.player_id,
      question.question_id,
      transaction
    );
    if (alreadyAnswered) {
      throw conflict('ALREADY_ANSWERED', 'You have already answered this question.');
    }

    const choice = await answerRepository.findByIdAndQuestion(
      data.choice_id,
      question.question_id,
      transaction
    );
    if (!choice) throw badRequest('CHOICE_NOT_IN_QUESTION', 'The selected choice does not belong to this question.');

    const now = new Date();
    const questionStartedAt = session.question_started_at || (pendingTurn && pendingTurn.started_at);
    const elapsedMs = questionStartedAt ? now.getTime() - new Date(questionStartedAt).getTime() : 0;
    const late = elapsedMs > ANSWER_LIMIT_MS;
    const points = pointsFor(question, choice.is_correct && !late, elapsedMs);
    const newScore = Number(player.score) + points;
    await playerAnswerRepository.create({
      player_id: player.player_id,
      question_id: question.question_id,
      choice_id: choice.answer_id,
      points,
      answered_at: now,
    }, transaction);
    await player.increment('score', { by: points, transaction });

    let positionChange = 0;
    let activePlayerId = session.active_player_id;
    if (pendingTurn && pendingTurn.event_type === 'QUESTION') {
      positionChange = late ? -3 : (choice.is_correct ? 2 : -2);
      const position = Math.max(1, Math.min(100, player.position + positionChange));
      const resolvedPosition = await applyTileEffect(session.board_id, position, transaction);
      await player.update({ position: resolvedPosition }, { transaction });
      await completePlayer(session, player, transaction);
      await turnRepository.update(pendingTurn, { ended_at: now }, transaction);
      activePlayerId = await advanceTurn(session, player, transaction);
    }

    return {
      correct: choice.is_correct,
      late,
      points_awarded: points,
      position_change: positionChange,
      position: player.position,
      score: newScore,
      active_player_id: activePlayerId,
    };
  });
}

async function punish(code, user, data) {
  return sequelize.transaction(async (transaction) => {
    const session = await sessionRepository.findByCode(code, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!session) throw notFound('SESSION_NOT_FOUND', 'Session not found.');
    assertRunning(session);

    const player = await findSeatedPlayer(session, user.user_id, transaction, transaction.LOCK.UPDATE);
    const pendingTurn = await turnRepository.findPending(session.session_id, transaction, transaction.LOCK.UPDATE);
    if (!pendingTurn || pendingTurn.event_type !== 'PUNISHMENT') {
      throw conflict('NO_PUNISHMENT_PENDING', 'There is no punishment to resolve.');
    }
    if (String(pendingTurn.player_id) !== String(player.player_id)) {
      throw forbidden('Only the active player may choose a punishment target.');
    }

    const target = await playerRepository.findByIdAndSession(
      data.target_player_id,
      session.session_id,
      transaction,
      transaction.LOCK.UPDATE
    );
    if (!target || String(target.player_id) === String(player.player_id)) {
      throw badRequest('INVALID_PUNISHMENT_TARGET', 'Choose another player in this game.');
    }
    if (target.finished_at) {
      throw conflict('PLAYER_FINISHED', 'A finished player cannot be punished.');
    }

    const now = new Date();
    const position = Math.max(1, target.position - data.amount);
    const resolvedPosition = await applyTileEffect(session.board_id, position, transaction);
    await target.update({ position: resolvedPosition }, { transaction });
    await turnRepository.update(pendingTurn, {
      event_target_player_id: target.player_id,
      event_amount: data.amount,
      ended_at: now,
    }, transaction);
    const activePlayerId = await advanceTurn(session, player, transaction);

    return {
      target_player_id: target.player_id,
      amount: data.amount,
      applied: resolvedPosition !== target.position || data.amount > 0,
      position: target.position,
      active_player_id: activePlayerId,
    };
  });
}

async function leaderboard(code, limit = 10) {
  const session = await sessionService.findOrFail(code);
  const players = await playerRepository.findAllSeats(session.session_id);
  const sorted = players.sort((left, right) => {
    if (left.finished_at && right.finished_at) {
      return left.finish_position - right.finish_position;
    }
    if (left.finished_at) return -1;
    if (right.finished_at) return 1;
    return right.score - left.score || right.position - left.position;
  });
  let rank = 0;
  let seen = 0;
  let previousScore = null;
  return sorted.slice(0, limit).map((player) => {
    seen += 1;
    if (player.score !== previousScore) rank = seen;
    previousScore = player.score;
    return {
      player_id: player.player_id,
      nickname: player.nickname,
      avatar_color: player.avatar_color,
      position: player.position,
      score: player.score,
      finished: Boolean(player.finished_at),
      finish_position: player.finish_position,
      rank: player.finished_at ? player.finish_position : rank,
    };
  });
}

module.exports = {
  getQuestion,
  roll,
  answer,
  punish,
  leaderboard,
  pointsFor,
  TURN_LIMIT_MS,
  resolveExpiredAction,
};
