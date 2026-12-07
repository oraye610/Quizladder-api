'use strict';

const { param, body, check } = require('express-validator');
const { pageRules } = require('./list.validator');

const questionSetId = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Question set ID must be a positive integer.')
    .toInt(),
];

const questionId = [
  param('questionId')
    .isInt({ min: 1 })
    .withMessage('Question ID must be a positive integer.')
    .toInt(),
];

const questionText = (required) => {
  const rule = body('question_text');
  if (!required) rule.optional();
  return rule
    .isString()
    .withMessage('Question text must be a string.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Question text is required.')
    .isLength({ max: 1000 })
    .withMessage('Question text must not exceed 1000 characters.');
};

const choicesRules = (required) => {
  const rule = body('choices');
  if (!required) rule.optional();
  return [
    rule
      .isArray({ min: 4, max: 4 })
      .withMessage('A question must have exactly four choices.')
      .bail()
      .custom((choices) => choices.filter((choice) => choice && choice.is_correct === true).length === 1)
      .withMessage('Exactly one choice must be correct.'),
    body('choices.*.answer_text')
      .isString()
      .withMessage('Choice text must be a string.')
      .bail()
      .trim()
      .notEmpty()
      .withMessage('Choice text is required.')
      .isLength({ max: 500 })
      .withMessage('Choice text must not exceed 500 characters.'),
    body('choices.*.is_correct')
      .custom((value) => typeof value === 'boolean')
      .withMessage('is_correct must be a boolean.'),
  ];
};

const createRules = [
  ...questionSetId,
  questionText(true),
  ...choicesRules(true),
];

const updateRules = [
  ...questionSetId,
  ...questionId,
  check().custom((value, { req }) => {
    const bodyFields = Object.keys(req.body || {});
    if (!bodyFields.length || bodyFields.some((field) => !['question_text', 'choices'].includes(field))) {
      throw new Error('Provide question_text or choices to update.');
    }
    return true;
  }),
  questionText(false),
  ...choicesRules(false),
];

const deleteRules = [...questionSetId, ...questionId];
const listRules = [...questionSetId, ...pageRules];

module.exports = {
  questionSetId,
  questionId,
  createRules,
  updateRules,
  deleteRules,
  listRules,
};
