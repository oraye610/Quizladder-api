'use strict';

const { Router } = require('express');
const controller = require('../controllers/user.controller');
const authRules = require('../validators/auth.validator');
const userRules = require('../validators/user.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');

const router = Router();

router.use(requireUser('ADMIN'));

router.get('/', controller.list);
router.patch(
  '/:id/role',
  userRules.idParam,
  authRules.roleRules,
  validate,
  controller.changeRole
);

module.exports = router;
