
'use strict';

const { sequelize } = require('../models');
const sessionRepository = require('../repositories/session.repository');
const questionSetRepository = require('../repositories/question-set.repository');
const boardRepository = require('../repositories/board.repository');
const playerRepository = require('../repositories/player.repository');
const questionRepository = require('../repositories/question.repository');
const { forbidden, notFound, conflict } = require('../errors/app-error');

const NEXT_STATUS = {
  WAITING: ['PLAYING', 'RUNNING', 'FINISHED'],
  PLAYING: ['FINISHED'],
  RUNNING: ['FINISHED'],
  FINISHED: [],
};
const ACTIVE_STATUSES = ['PLAYING', 'RUNNING'];

async function findOrFail(code) {
  const session = await sessionRepository.findByCode(code);

  if (!session) {
    throw notFound('SESSION_NOT_FOUND', 'Session not found.');
  }

  return session;
}

async function create(data, user) {
  const questionSet = await questionSetRepository.findByIdAndHost(
    data.question_set_id,
    user.host_id
  );

  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', 'Question set not found.');
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const joinCode = String(
      Math.floor(100000 + Math.random() * 900000)
    );

    try {
      return await sequelize.transaction(async (transaction) => {
        const board = await boardRepository.createWithTiles(transaction);

        return sessionRepository.create({
          host_id: user.host_id,
          question_set_id: questionSet.question_set_id,
          board_id: board.board_id,
          join_code: joinCode,
          status: 'WAITING',
          created_at: new Date(),
          started_at: null,
          finished_at: null,
        }, transaction);
      });
    } catch (error) {
      const isJoinCodeConflict =
        error.name === 'SequelizeUniqueConstraintError' &&
        (
          error.errors?.some((item) => item.path === 'join_code') ||
          error.fields?.join_code !== undefined ||
          error.parent?.constraint === 'game_sessions_join_code_key'
        );

      if (isJoinCodeConflict && attempt < 4) {
        continue;
      }

      if (isJoinCodeConflict) {
        throw conflict(
          'JOIN_CODE_GENERATION_FAILED',
          'Could not generate a unique join code.'
        );
      }

      throw error;
    }
  }
}

async function changeStatus(code, changes, user) {
  const session = await findOrFail(code);

  if (
    String(session.host_id) !== String(user.host_id) &&
    user.role !== 'ADMIN'
  ) {
    throw forbidden('This game belongs to another host.');
  }

  const updates = {};
  if (changes.status) {
    if (!NEXT_STATUS[session.status]?.includes(changes.status)) {
      throw conflict(
        'INVALID_STATUS_CHANGE',
        `A ${session.status} game cannot become ${changes.status}.`
      );
    }

    updates.status = changes.status;
    if (ACTIVE_STATUSES.includes(changes.status)) {
      const [playerCount, questionCount, players] = await Promise.all([
        playerRepository.countBySession(session.session_id),
        questionRepository.countBySet(session.question_set_id),
        playerRepository.findAllSeats(session.session_id),
      ]);
      if (playerCount < 2) {
        throw conflict('NOT_ENOUGH_PLAYERS', 'At least two players must join before the game starts.');
      }
      if (!questionCount) {
        throw conflict('NO_QUESTIONS', 'Add at least one question before starting the game.');
      }

      const now = new Date();
      updates.started_at = now;
      updates.current_position = 1;
      updates.question_started_at = now;
      updates.active_player_id = players[0].player_id;
      updates.turn_started_at = now;
    }
    if (changes.status === 'FINISHED') {
      const [playerCount, finishedCount] = await Promise.all([
        playerRepository.countBySession(session.session_id),
        playerRepository.countFinished(session.session_id),
      ]);
      if (playerCount === 0 || playerCount > finishedCount) {
        throw conflict('GAME_NOT_COMPLETE', 'Every player must reach tile 100 before the game can finish.');
      }
      updates.finished_at = new Date();
      updates.active_player_id = null;
      updates.turn_started_at = null;
      updates.question_started_at = null;
    }
  }

  if (changes.current_position !== undefined) {
    if (!ACTIVE_STATUSES.includes(session.status)) {
      throw conflict('GAME_NOT_RUNNING', 'The game must be running to advance the question.');
    }
    const questionCount = await questionRepository.countBySet(session.question_set_id);
    if (session.current_position >= questionCount) {
      throw conflict('NO_MORE_QUESTIONS', 'There are no more questions in this set.');
    }
    if (changes.current_position !== session.current_position + 1) {
      throw conflict('NOT_NEXT_QUESTION', 'Only the next question can be selected.');
    }
    updates.current_position = changes.current_position;
    updates.question_started_at = new Date();
  }

  return sessionRepository.update(session, updates);
}

module.exports = {
  findOrFail,
  create,
  changeStatus,
  ACTIVE_STATUSES,
};
