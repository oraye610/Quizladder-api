
'use strict';

const express = require('express');
const router = express.Router();

const sessionController = require('../controllers/session.controller');
const gameplayController = require('../controllers/gameplay.controller');
const sessionValidator = require('../validators/session.validator');
const gameplayValidator = require('../validators/gameplay.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');

// Create a new game session (HOST only).
router.post(
  '/',
  requireUser('HOST'),
  sessionValidator.createRules,
  validate,
  sessionController.create
);

// Get a session using its join code.
router.get(
  '/:code',
  sessionValidator.joinCodeRules,
  validate,
  sessionController.getByCode
);

// Change session status (HOST only).
router.patch(
  '/:code',
  requireUser('HOST', 'ADMIN'),
  sessionValidator.joinCodeRules,
  sessionValidator.statusRules,
  validate,
  sessionController.changeStatus
);

router.get(
  '/:code/question',
  requireUser('PLAYER'),
  sessionValidator.joinCodeRules,
  validate,
  gameplayController.getQuestion
);

router.post(
  '/:code/roll',
  requireUser('PLAYER'),
  sessionValidator.joinCodeRules,
  validate,
  gameplayController.roll
);

router.post(
  '/:code/answers',
  requireUser('PLAYER'),
  sessionValidator.joinCodeRules,
  gameplayValidator.answerRules,
  validate,
  gameplayController.answer
);

router.post(
  '/:code/punishments',
  requireUser('PLAYER'),
  sessionValidator.joinCodeRules,
  gameplayValidator.punishmentRules,
  validate,
  gameplayController.punish
);

router.get(
  '/:code/leaderboard',
  sessionValidator.leaderboardRules,
  validate,
  gameplayController.leaderboard
);

module.exports = router;
