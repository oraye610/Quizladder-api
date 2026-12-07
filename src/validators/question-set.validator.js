
'use strict';

const { param, query, body, check } = require('express-validator');
const listRules = require('./list.validator');

const idParam = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Question set ID must be a positive integer.'),
];

const createRules = [
  body('name')
    .isString()
    .withMessage('Question set name must be a string.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Question set name is required.')
    .isLength({ min: 3, max: 100 })
    .withMessage('Question set name must be between 3 and 100 characters.'),
];

const updateRules = [
  ...idParam,

  check()
    .custom((value, { req }) => {
      if (!req.body || Object.keys(req.body).length === 0) {
        throw new Error('At least one field is required to update.');
      }
      return true;
    }),

  body('name')
    .optional()
    .isString()
    .withMessage('Question set name must be a string.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Question set name cannot be empty.')
    .isLength({ max: 100 })
    .withMessage('Question set name must not exceed 100 characters.'),
];

const listRulesForQuestionSets = [
  ...listRules.pageRules,
  ...listRules.searchRules,
  ...listRules.sortRules(['question_set_id', 'name', 'created_at']),
];

const getRules = [
  ...idParam,
  query('include')
    .optional()
    .isIn(['questions'])
    .withMessage('include must be questions.'),
];

module.exports = {
  idParam,
  createRules,
  updateRules,
  listRules: listRulesForQuestionSets,
  getRules,
};
