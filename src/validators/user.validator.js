'use strict';

const { param } = require('express-validator');

const idParam = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer.'),
];

module.exports = { idParam };
