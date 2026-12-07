'use strict';

const { matchedData } = require('express-validator');
const env = require('../config/env');
const authService = require('../services/auth.service');
const { toJson } = require('../serializers/user.serializer');

async function register(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  const user = await authService.register(data);
  return res.status(201).json({ user: toJson(user) });
}

async function login(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  const result = await authService.login(data);
  return res.status(200).json({
    token: result.token,
    token_type: 'Bearer',
    expires_in: env.jwt.expiresIn,
    user: toJson(result.user),
  });
}

async function me(req, res) {
  return res.status(200).json({ user: toJson(req.account) });
}

module.exports = {
  register,
  login,
  me,
};
