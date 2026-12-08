
'use strict';

const { QueryTypes } = require('sequelize');
const { Session, sequelize } = require('../models');

function findByCode(code, options = {}) {
  return Session.findOne({
    where: { join_code: code },
    ...options,
  });
}

function findById(sessionId, options = {}) {
  return Session.findByPk(sessionId, options);
}

function findExpiredSessionIds(turnDeadline, questionDeadline) {
  return sequelize.query(`
    SELECT s.session_id
    FROM game_sessions AS s
    WHERE s.status = 'RUNNING'
      AND s.active_player_id IS NOT NULL
      AND (
        (
          EXISTS (
            SELECT 1
            FROM turns AS t
            WHERE t.session_id = s.session_id
              AND t.event_type = 'QUESTION'
              AND t.ended_at IS NULL
              AND COALESCE(s.question_started_at, t.started_at) <= :questionDeadline
          )
        )
        OR (
          s.turn_started_at <= :turnDeadline
          AND NOT EXISTS (
            SELECT 1
            FROM turns AS t
            WHERE t.session_id = s.session_id
              AND t.ended_at IS NULL
          )
        )
      )
    ORDER BY s.session_id ASC
  `, {
    type: QueryTypes.SELECT,
    replacements: { turnDeadline, questionDeadline },
  });
}

function countByQuestionSet(questionSetId, transaction) {
  return Session.count({ where: { question_set_id: questionSetId }, transaction });
}

function create(data, transaction) {
  return Session.create(data, { transaction });
}

function update(session, changes, transaction) {
  return session.update(changes, { transaction });
}

module.exports = {
  findByCode,
  findById,
  findExpiredSessionIds,
  countByQuestionSet,
  create,
  update,
};
