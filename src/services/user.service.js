'use strict';

const crypto = require('crypto');
const password = require('../security/password');
const userRepository = require('../repositories/user.repository');
const hostRepository = require('../repositories/host.repository');
const { conflict, notFound } = require('../errors/app-error');

async function list() {
  return userRepository.findAll();
}

async function linkHostAccount(user) {
  let host = await hostRepository.findByUserId(user.user_id);
  if (!host) {
    host = await hostRepository.findByUsername(user.school_id);
  }

  if (host) {
    await hostRepository.update(host, { user_id: user.user_id });
    return;
  }

  const credentials = await userRepository.findForLogin(user.school_id);
  const hostPasswordHash = credentials.password_hash || await password.hash(
    crypto.randomBytes(32).toString('hex')
  );

  await hostRepository.create({
    user_id: user.user_id,
    username: user.school_id,
    password_hash: hostPasswordHash,
  });
}

async function changeRole(id, role, actor) {
  if (String(id) === String(actor.user_id)) {
    throw conflict('CANNOT_CHANGE_OWN_ROLE', 'Admins cannot change their own role.');
  }

  const user = await userRepository.findById(id);
  if (!user) {
    throw notFound('USER_NOT_FOUND', 'User not found.');
  }

  if (role === 'HOST') {
    await linkHostAccount(user);
  }

  return userRepository.update(user, { role });
}

module.exports = {
  list,
  changeRole,
};
