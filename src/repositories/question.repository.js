'use strict';

const { Question, Answer } = require('../models');
const { toOffset } = require('../utils/paginate');

function findAndCountAllBySet(questionSetId, { page, limit }, transaction) {
  return Question.findAndCountAll({
    where: { question_set_id: questionSetId },
    include: [{ model: Answer, as: 'choices' }],
    distinct: true,
    order: [
      ['question_id', 'ASC'],
      [{ model: Answer, as: 'choices' }, 'choice_index', 'ASC'],
    ],
    ...toOffset({ page, limit }),
    transaction,
  });
}

function findById(questionId, { includeChoices = false, transaction } = {}) {
  const options = { transaction };
  if (includeChoices) {
    options.include = [{ model: Answer, as: 'choices' }];
    options.order = [[{ model: Answer, as: 'choices' }, 'choice_index', 'ASC']];
  }
  return Question.findByPk(questionId, options);
}

function findByIdAndSet(questionId, questionSetId, transaction) {
  return Question.findOne({
    where: { question_id: questionId, question_set_id: questionSetId },
    transaction,
  });
}

function findAtPosition(questionSetId, position, transaction) {
  return Question.findOne({
    where: { question_set_id: questionSetId },
    offset: position - 1,
    order: [['question_id', 'ASC']],
    transaction,
  }).then((question) => question && findById(question.question_id, {
    includeChoices: true,
    transaction,
  }));
}

function findAllForSet(questionSetId, transaction) {
  return Question.findAll({
    where: { question_set_id: questionSetId },
    include: [{ model: Answer, as: 'choices' }],
    order: [['question_id', 'ASC'], [{ model: Answer, as: 'choices' }, 'choice_index', 'ASC']],
    transaction,
  });
}

function countBySet(questionSetId, transaction) {
  return Question.count({ where: { question_set_id: questionSetId }, transaction });
}

function create(data, transaction) {
  return Question.create(data, { transaction });
}

function update(question, changes, transaction) {
  return question.update(changes, { transaction });
}

function remove(question, transaction) {
  return question.destroy({ transaction });
}

module.exports = {
  findAndCountAllBySet,
  findById,
  findByIdAndSet,
  findAtPosition,
  findAllForSet,
  countBySet,
  create,
  update,
  remove,
};
