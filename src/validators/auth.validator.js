'use strict';

const { body } = require('express-validator');

const registerRules = [
  body('school_id')
    .isString()
    .withMessage('School ID must be a string.')
    .bail()
    .matches(/^\d{4}-\d{4}$/)
    .withMessage('School ID must have the format NNNN-NNNN.'),

  body('full_name')
    .isString()
    .withMessage('Full name must be a string.')
    .bail()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters.'),

  body('email')
    .isString()
    .withMessage('Email must be a string.')
    .bail()
    .trim()
    .isEmail()
    .withMessage('Email must be valid.')
    .normalizeEmail(),

  body('password')
    .isString()
    .withMessage('Password must be a string.')
    .bail()
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be between 8 and 72 characters.')
    .matches(/^(?=.*[A-Za-z])(?=.*\d).+$/)
    .withMessage('Password must contain at least one letter and one number.'),
];

const loginRules = [
  body('school_id')
    .exists()
    .withMessage('School ID is required.')
    .bail()
    .isString()
    .withMessage('School ID must be a string.'),

  body('password')
    .exists()
    .withMessage('Password is required.')
    .bail()
    .isString()
    .withMessage('Password must be a string.'),
];

const roleRules = [
  body('role')
    .isString()
    .withMessage('Role must be a string.')
    .bail()
    .isIn(['PLAYER', 'HOST', 'ADMIN'])
    .withMessage('Role must be PLAYER, HOST, or ADMIN.'),
];

module.exports = {
  registerRules,
  loginRules,
  roleRules,
};
