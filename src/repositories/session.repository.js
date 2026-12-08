
'use strict';

const { Session } = require('../models');

function findByCode(code, options = {}) {
  return Session.findOne({
    where: { join_code: code },
    ...options,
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
  countByQuestionSet,
  create,
  update,
};
