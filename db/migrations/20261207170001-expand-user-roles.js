'use strict';

const LEGACY_ROLES = ['STUDENT', 'FACULTY', 'STAFF'];
const USER_ROLES = [...LEGACY_ROLES, 'PLAYER', 'HOST', 'ADMIN'];

module.exports = {
  async up(queryInterface) {
    await queryInterface.removeConstraint('users', 'users_role_check');
    await queryInterface.addConstraint('users', {
      fields: ['role'],
      type: 'check',
      name: 'users_role_check',
      where: { role: USER_ROLES },
    });
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint('users', 'users_role_check');
    await queryInterface.bulkUpdate('users', { role: 'STUDENT' }, { role: 'PLAYER' });
    await queryInterface.bulkUpdate('users', { role: 'FACULTY' }, { role: 'HOST' });
    await queryInterface.bulkUpdate('users', { role: 'STAFF' }, { role: 'ADMIN' });
    await queryInterface.addConstraint('users', {
      fields: ['role'],
      type: 'check',
      name: 'users_role_check',
      where: { role: LEGACY_ROLES },
    });
  },
};
