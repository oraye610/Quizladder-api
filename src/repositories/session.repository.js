
'use strict';

const { Session } = require('../models');

function findByCode(code) {
  return Session.findOne({
    where: { join_code: code },
  });
}

function countByQuestionSet(questionSetId, transaction) {
  return Session.count({ where: { question_set_id: questionSetId }, transaction });
}

function create(data, transaction) {
  return Session.create(data, { transaction });
}

function update(session, changes) {
  return session.update(changes);
}

module.exports = {
  findByCode,
  countByQuestionSet,
  create,
  update,
};
