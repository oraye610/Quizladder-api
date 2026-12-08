
'use strict';

const { param, body, query } = require('express-validator');

const joinCodeRules = [
  param('code')
    .isLength({ min: 6, max: 6 })
    .withMessage('Join code must be exactly 6 characters.')
    .isNumeric()
    .withMessage('Join code must contain only numbers.'),
];

const createRules = [
  body('question_set_id')
    .isInt({ min: 1 })
    .withMessage('Question set ID must be a positive integer.'),
];

const statusRules = [
  body('status')
    .optional()
    .trim()
    .isIn(['PLAYING', 'RUNNING', 'FINISHED'])
    .withMessage('Status must be PLAYING, RUNNING, or FINISHED.'),
  body('current_position')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Current position must be a positive integer.')
    .toInt(),
  body().custom((value) => {
    const bodyValue = value || {};
    if (bodyValue.status === undefined && bodyValue.current_position === undefined) {
      throw new Error('Provide a status or current_position.');
    }
    return true;
  }),
];

const leaderboardRules = [
  param('code')
    .isLength({ min: 6, max: 6 })
    .isNumeric()
    .withMessage('Join code must be exactly six digits.'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100.')
    .toInt(),
];

module.exports = {
  joinCodeRules,
  createRules,
  statusRules,
  leaderboardRules,
};
