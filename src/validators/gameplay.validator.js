'use strict';

const { body } = require('express-validator');

const answerRules = [
  body('question_id')
    .isInt({ min: 1 })
    .withMessage('Question ID must be a positive integer.')
    .toInt(),
  body('choice_id')
    .isInt({ min: 1 })
    .withMessage('Choice ID must be a positive integer.')
    .toInt(),
];

const punishmentRules = [
  body('target_player_id')
    .isInt({ min: 1 })
    .withMessage('Target player ID must be a positive integer.')
    .toInt(),
  body('amount')
    .isInt({ min: 1, max: 6 })
    .withMessage('Punishment must be between 1 and 6 tiles.')
    .toInt(),
];

module.exports = {
  answerRules,
  punishmentRules,
};
