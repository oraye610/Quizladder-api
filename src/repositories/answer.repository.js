'use strict';

const { Answer } = require('../models');

function createMany(answers, transaction) {
  return Answer.bulkCreate(answers, { transaction, returning: true });
}

function removeByQuestionId(questionId, transaction) {
  return Answer.destroy({
    where: { question_id: questionId },
    transaction,
  });
}

module.exports = {
  createMany,
  removeByQuestionId,
};
