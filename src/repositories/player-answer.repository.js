'use strict';

const { PlayerAnswer } = require('../models');

function findByPlayerAndQuestion(playerId, questionId, transaction, lock) {
  return PlayerAnswer.findOne({
    where: { player_id: playerId, question_id: questionId },
    transaction,
    lock,
  });
}

function findQuestionIdsByPlayer(playerId, transaction) {
  return PlayerAnswer.findAll({
    where: { player_id: playerId },
    attributes: ['question_id'],
    raw: true,
    transaction,
  }).then((rows) => rows.map((row) => String(row.question_id)));
}

function create(data, transaction) {
  return PlayerAnswer.create(data, { transaction });
}

module.exports = {
  findByPlayerAndQuestion,
  findQuestionIdsByPlayer,
  create,
};
