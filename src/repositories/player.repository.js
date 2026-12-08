
'use strict';

const { Player, Sequelize } = require('../models');
const { Op } = Sequelize;

// Find an existing player in a session.
function findSeat(sessionId, userId, transaction, lock) {
  return Player.findOne({
    where: {
      session_id: sessionId,
      user_id: userId,
    },
    transaction,
    lock,
  });
}

function findByIdAndSession(playerId, sessionId, transaction, lock) {
  return Player.findOne({
    where: { player_id: playerId, session_id: sessionId },
    transaction,
    lock,
  });
}

function findAllSeats(sessionId, transaction, lock) {
  return Player.findAll({
    where: { session_id: sessionId },
    order: [['joined_at', 'ASC'], ['player_id', 'ASC']],
    transaction,
    lock,
  });
}

// Count players currently in a session.
function countBySession(sessionId, transaction) {
  return Player.count({
    where: { session_id: sessionId },
    transaction,
  });
}

function countFinished(sessionId, transaction) {
  return Player.count({
    where: { session_id: sessionId, finished_at: { [Op.ne]: null } },
    transaction,
  });
}

// Get all players in a session.
function findAllBySession(sessionId) {
  return Player.findAll({
    where: { session_id: sessionId },
    attributes: [
      'player_id',
      'nickname',
      'position',
      'score',
      'finish_position',
      'avatar_color',
    ],
    order: [['joined_at', 'ASC']],
  });
}

// Create a new player.
function create(data) {
  return Player.create(data);
}

function createWithTransaction(data, transaction) {
  return Player.create(data, { transaction });
}

module.exports = {
  findSeat,
  findByIdAndSession,
  findAllSeats,
  countBySession,
  countFinished,
  findAllBySession,
  create,
  createWithTransaction,
};
