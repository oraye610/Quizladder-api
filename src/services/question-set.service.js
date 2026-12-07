
'use strict';

const questionSetRepository = require('../repositories/question-set.repository');
const { notFound, forbidden } = require('../errors/app-error');

async function list(options) {
  return questionSetRepository.findAndCountAll(options);
}

async function get(id, includeQuestions = false) {
  const questionSet = await questionSetRepository.findById(id, { includeQuestions });

  if (!questionSet) {
    throw notFound(
      'QUESTION_SET_NOT_FOUND',
      'Question set not found.'
    );
  }

  return questionSet;
}

async function findOwned(id, hostId) {
  const questionSet = await get(id);
  if (String(questionSet.host_id) !== String(hostId)) {
    throw forbidden('You do not own this question set.');
  }
  return questionSet;
}

async function create(data) {
  return questionSetRepository.create(data);
}

async function update(id, hostId, changes) {
  const questionSet = await findOwned(id, hostId);
  return questionSetRepository.update(questionSet, changes);
}

async function updateCover(id, hostId, coverPath) {
  const questionSet = await findOwned(id, hostId);
  return questionSetRepository.update(questionSet, { cover_path: coverPath });
}

async function remove(id, hostId) {
  const questionSet = await findOwned(id, hostId);

  await questionSetRepository.remove(questionSet);
}

module.exports = {
  list,
  get,
  findOwned,
  create,
  update,
  updateCover,
  remove,
};
