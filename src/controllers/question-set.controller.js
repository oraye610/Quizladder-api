
'use strict';

const { matchedData } = require('express-validator');
const fs = require('fs');
const questionSetService = require('../services/question-set.service');
const { envelope } = require('../utils/paginate');
const questionService = require('../services/question.service');

function toJson(questionSet) {
  const result = {
    question_set_id: questionSet.question_set_id,
    name: questionSet.name,
    created_at: questionSet.created_at,
    cover_path: questionSet.cover_path,
  };

  if (Array.isArray(questionSet.questions)) {
    result.questions = questionSet.questions.map((question) => questionService.toJson(question));
  }

  return result;
}

// GET /question-sets
async function list(req, res) {
  const options = matchedData(req, { locations: ['query'] });
  const { rows, count } = await questionSetService.list({
    page: options.page || 1,
    limit: options.limit || 10,
    q: options.q,
    sort: options.sort || 'question_set_id',
    order: (options.order || 'asc').toUpperCase(),
  });

  return res.status(200).json(envelope(
    rows.map(toJson),
    count,
    { page: options.page || 1, limit: options.limit || 10 }
  ));
}

// GET /question-sets/:id
async function get(req, res) {
  const { id } = matchedData(req, {
    locations: ['params'],
  });

  const query = matchedData(req, { locations: ['query'] });
  const questionSet = await questionSetService.get(id, query.include === 'questions');

  return res.status(200).json(toJson(questionSet));
}

// POST /question-sets
async function create(req, res) {
  const data = matchedData(req, {
    locations: ['body'],
  });

  const questionSet = await questionSetService.create({
    ...data,
    host_id: req.user.host_id,
  });

  return res.status(201).json(toJson(questionSet));
}

// PATCH /question-sets/:id
async function update(req, res) {
  const { id } = matchedData(req, {
    locations: ['params'],
  });

  const changes = matchedData(req, {
    locations: ['body'],
  });

  const questionSet = await questionSetService.update(
    id,
    req.user.host_id,
    changes
  );

  return res.status(200).json(toJson(questionSet));
}

async function listQuestions(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const options = matchedData(req, { locations: ['query'] });
  const page = options.page || 1;
  const limit = options.limit || 10;
  const { rows, count } = await questionService.listForSet(id, { page, limit });
  return res.status(200).json(envelope(
    rows.map(questionService.toJson),
    count,
    { page, limit }
  ));
}

async function createQuestion(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const question = await questionService.createForSet(id, req.user.host_id, data);
  return res.status(201).json({ data: questionService.toJson(question) });
}

async function updateQuestion(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const question = await questionService.updateForSet(
    id,
    questionId,
    req.user.host_id,
    data
  );
  return res.status(200).json({ data: questionService.toJson(question) });
}

async function deleteQuestion(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  await questionService.deleteForSet(id, questionId, req.user.host_id);
  return res.status(204).end();
}

async function authorizeCover(req, res, next) {
  const { id } = matchedData(req, { locations: ['params'] });
  req.questionSet = await questionSetService.findOwned(id, req.user.host_id);
  return next();
}

async function uploadCover(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const coverPath = `covers/${req.file.filename}`;
  try {
    const questionSet = await questionSetService.updateCover(
      id,
      req.user.host_id,
      coverPath
    );
    return res.status(200).json(toJson(questionSet));
  } catch (error) {
    try {
      await fs.promises.unlink(req.file.path);
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'Cover update and cleanup failed.');
    }
    throw error;
  }
}

// DELETE /question-sets/:id
async function remove(req, res) {
  const { id } = matchedData(req, {
    locations: ['params'],
  });

  await questionSetService.remove(id, req.user.host_id);

  res.status(204).end();
}

module.exports = {
  list,
  get,
  create,
  update,
  remove,
  listQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  authorizeCover,
  uploadCover,
};
