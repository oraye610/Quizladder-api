'use strict';

const { Host } = require('../models');

function findByUsername(username) {
  return Host.findOne({
    where: { username },
  });
}

function findByUserId(userId) {
  return Host.findOne({ where: { user_id: userId } });
}

function create(data) {
  return Host.create(data);
}

function update(host, changes) {
  return host.update(changes);
}

module.exports = {
  findByUsername,
  findByUserId,
  create,
  update,
};