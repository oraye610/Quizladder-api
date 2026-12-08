'use strict';

const { Turn } = require('../models');

function findPending(sessionId, transaction, lock) {
  return Turn.findOne({
    where: { session_id: sessionId, ended_at: null },
    order: [['turn_number', 'DESC']],
    transaction,
    lock,
  });
}

function countBySession(sessionId, transaction) {
  return Turn.count({ where: { session_id: sessionId }, transaction });
}

function create(data, transaction) {
  return Turn.create(data, { transaction });
}

function update(turn, changes, transaction) {
  return turn.update(changes, { transaction });
}

module.exports = { findPending, countBySession, create, update };
