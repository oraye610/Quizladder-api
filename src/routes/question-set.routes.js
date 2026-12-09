
'use strict';

const { Router } = require('express');
const controller = require('../controllers/question-set.controller');
const rules = require('../validators/question-set.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');
const questionRules = require('../validators/question.validator');
const uploadCover = require('../middlewares/upload-cover');

const router = Router();

// Only authenticated HOST users can access question sets.
router.use(requireUser('HOST'));

router.get('/', rules.listRules, validate, controller.list);

router.post(
  '/',
  rules.createRules,
  validate,
  controller.create
);

router.get(
  '/:id',
  rules.getRules,
  validate,
  controller.get
);

router.get(
  '/:id/questions',
  questionRules.listRules,
  validate,
  controller.listQuestions
);

router.post(
  '/:id/questions',
  questionRules.createRules,
  validate,
  controller.createQuestion
);

router.patch(
  '/:id/questions/:questionId',
  questionRules.updateRules,
  validate,
  controller.updateQuestion
);

router.delete(
  '/:id/questions/:questionId',
  questionRules.deleteRules,
  validate,
  controller.deleteQuestion
);

router.put(
  '/:id/cover',
  rules.idParam,
  validate,
  controller.authorizeCover,
  uploadCover,
  controller.uploadCover
);

router.patch(
  '/:id',
  rules.updateRules,
  validate,
  controller.update
);

router.delete(
  '/:id',
  rules.idParam,
  validate,
  controller.remove
);


module.exports = router;
