'use strict';

const { sequelize } = require('../models');
const questionSetRepository = require('../repositories/question-set.repository');
const questionRepository = require('../repositories/question.repository');
const answerRepository = require('../repositories/answer.repository');
const sessionRepository = require('../repositories/session.repository');
const { notFound, forbidden, conflict } = require('../errors/app-error');

function toJson(question) {
  return {
    question_id: question.question_id,
    question_text: question.question_text,
    choices: (question.choices || []).map((choice) => ({
      answer_id: choice.answer_id,
      choice_index: choice.choice_index,
      answer_text: choice.answer_text,
      is_correct: choice.is_correct,
    })),
  };
}

async function findMutableSet(questionSetId, hostId, transaction) {
  const questionSet = await questionSetRepository.findById(questionSetId, { transaction });
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', 'Question set not found.');
  }
  if (String(questionSet.host_id) !== String(hostId)) {
    throw forbidden('You do not own this question set.');
  }
  if (await sessionRepository.countByQuestionSet(questionSetId, transaction)) {
    throw conflict('QUESTION_SET_IN_USE', 'A question set used by a game cannot be changed.');
  }
  return questionSet;
}

function prepareChoices(questionId, choices) {
  return choices.map((choice, index) => ({
    question_id: questionId,
    choice_index: index + 1,
    answer_text: choice.answer_text,
    is_correct: choice.is_correct,
  }));
}

async function listForSet(questionSetId, options) {
  const questionSet = await questionSetRepository.findById(questionSetId);
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', 'Question set not found.');
  }
  return questionRepository.findAndCountAllBySet(questionSetId, options);
}

async function createForSet(questionSetId, hostId, data) {
  return sequelize.transaction(async (transaction) => {
    await findMutableSet(questionSetId, hostId, transaction);
    const question = await questionRepository.create({
      question_set_id: questionSetId,
      question_text: data.question_text,
    }, transaction);
    await answerRepository.createMany(
      prepareChoices(question.question_id, data.choices),
      transaction
    );
    return questionRepository.findById(question.question_id, {
      includeChoices: true,
      transaction,
    });
  });
}

async function updateForSet(questionSetId, questionId, hostId, changes) {
  return sequelize.transaction(async (transaction) => {
    await findMutableSet(questionSetId, hostId, transaction);
    const question = await questionRepository.findByIdAndSet(
      questionId,
      questionSetId,
      transaction
    );
    if (!question) {
      throw notFound('QUESTION_NOT_FOUND', 'Question not found.');
    }

    const questionChanges = {};
    if (changes.question_text !== undefined) questionChanges.question_text = changes.question_text;
    if (Object.keys(questionChanges).length) {
      await questionRepository.update(question, questionChanges, transaction);
    }

    if (changes.choices !== undefined) {
      await answerRepository.removeByQuestionId(questionId, transaction);
      await answerRepository.createMany(
        prepareChoices(questionId, changes.choices),
        transaction
      );
    }

    return questionRepository.findById(questionId, {
      includeChoices: true,
      transaction,
    });
  });
}

async function deleteForSet(questionSetId, questionId, hostId) {
  await sequelize.transaction(async (transaction) => {
    await findMutableSet(questionSetId, hostId, transaction);
    const question = await questionRepository.findByIdAndSet(
      questionId,
      questionSetId,
      transaction
    );
    if (!question) {
      throw notFound('QUESTION_NOT_FOUND', 'Question not found.');
    }
    await answerRepository.removeByQuestionId(questionId, transaction);
    await questionRepository.remove(question, transaction);
  });
}

module.exports = {
  toJson,
  listForSet,
  createForSet,
  updateForSet,
  deleteForSet,
};
