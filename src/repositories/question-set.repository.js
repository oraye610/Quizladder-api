
'use strict';

const { QuestionSet, Question, Answer, Sequelize } = require('../models');
const { toOffset } = require('../utils/paginate');
const { Op } = Sequelize;

function findAndCountAll({ page, limit, q, sort, order }) {
  const where = {};
  if (q) where.name = { [Op.iLike]: `%${q}%` };

  return QuestionSet.findAndCountAll({
    where,
    order: [[sort, order]],
    ...toOffset({ page, limit }),
  });
}

function findById(id, { includeQuestions = false, transaction } = {}) {
  const options = { transaction };
  if (includeQuestions) {
    options.include = [{
      model: Question,
      as: 'questions',
      include: [{ model: Answer, as: 'choices' }],
    }];
    options.order = [
      [{ model: Question, as: 'questions' }, 'question_id', 'ASC'],
      [{ model: Question, as: 'questions' }, { model: Answer, as: 'choices' }, 'choice_index', 'ASC'],
    ];
  }
  return QuestionSet.findByPk(id, options);
}

function findByIdAndHost(id, hostId) {
  return QuestionSet.findOne({
    where: {
      question_set_id: id,
      host_id: hostId,
    },
  });
}

function create(data) {
  return QuestionSet.create(data);
}

function update(questionSet, changes, transaction) {
  return questionSet.update(changes, { transaction });
}

function remove(questionSet) {
  return questionSet.destroy();
}

module.exports = {
  findAndCountAll,
  findById,
  findByIdAndHost,
  create,
  update,
  remove,
};
