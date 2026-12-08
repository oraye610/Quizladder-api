
'use strict';

const { param, body } = require('express-validator');

const joinCodeRules = [
  param('code')
    .isLength({ min: 6, max: 6 })
    .withMessage('Join code must be exactly 6 characters.')
    .isNumeric()
    .withMessage('Join code must contain only numbers.'),
];

const joinRules = [
  body('nickname')
    .trim()
    .notEmpty()
    .withMessage('Nickname cannot be empty.')
    .isLength({ min: 2, max: 30 })
    .withMessage('Nickname must be between 2 and 30 characters.'),
];

module.exports = {
  joinCodeRules,
  joinRules,
};
