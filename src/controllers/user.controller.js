'use strict';

const { matchedData } = require('express-validator');
const userService = require('../services/user.service');
const { toJson } = require('../serializers/user.serializer');

async function list(req, res) {
  const users = await userService.list();
  return res.status(200).json({ users: users.map(toJson) });
}

async function changeRole(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const { role } = matchedData(req, { locations: ['body'] });
  const user = await userService.changeRole(id, role, req.user);
  return res.status(200).json({ user: toJson(user) });
}

module.exports = {
  list,
  changeRole,
};
