'use strict';

const { QueryTypes } = require('sequelize');
const password = require('../../src/security/password');

const DEMO_PASSWORD = 'QuizLadder-Demo-2026';
const DEMO_ACCOUNTS = [
  {
    school_id: '2099-0001',
    full_name: 'Demo Administrator',
    email: 'admin@quizladder.test',
    role: 'ADMIN',
    password_hash: null,
  },
  {
    school_id: '2099-0002',
    full_name: 'Demo Host',
    email: 'host@quizladder.test',
    role: 'HOST',
    password_hash: null,
  },
  {
    school_id: '2099-0003',
    full_name: 'Second Demo Host',
    email: 'host2@quizladder.test',
    role: 'HOST',
    password_hash: null,
  },
];

const SEEDED_PLAYER_IDS = [
  '2023-00123', '2023-00456', '2023-00789',
  '2024-00111', '2024-00222', '2024-00333',
  '2024-00444', '2024-00555', '2024-00666',
  '2024-00777', '2025-00111', '2025-00222',
  '2025-00333', '2025-00444', '2025-00555',
  'FAC-0042',
];

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert('users', DEMO_ACCOUNTS);

    const hash = await password.hash(DEMO_PASSWORD);
    await queryInterface.bulkUpdate(
      'users',
      { password_hash: hash },
      { password_hash: null }
    );

    await queryInterface.bulkUpdate(
      'users',
      { role: 'PLAYER' },
      { role: ['STUDENT', 'FACULTY', 'STAFF'] }
    );

    const users = await queryInterface.sequelize.query(
      'SELECT user_id, school_id FROM users WHERE school_id IN (:schoolIds)',
      {
        replacements: { schoolIds: ['2099-0002', '2099-0003'] },
        type: QueryTypes.SELECT,
      }
    );
    const userIds = new Map(users.map((user) => [user.school_id, user.user_id]));

    await queryInterface.bulkUpdate(
      'hosts',
      { user_id: userIds.get('2099-0002') },
      { username: 'librarian' }
    );
    await queryInterface.bulkUpdate(
      'hosts',
      { user_id: userIds.get('2099-0003') },
      { username: 'librarian2' }
    );

    await queryInterface.bulkUpdate(
      'users',
      { role: 'PLAYER' },
      { school_id: 'FAC-0042' }
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkUpdate('hosts', { user_id: null }, { username: 'librarian' });
    await queryInterface.bulkUpdate('hosts', { user_id: null }, { username: 'librarian2' });
    await queryInterface.bulkDelete(
      'users',
      { school_id: ['2099-0001', '2099-0002', '2099-0003'] }
    );
    await queryInterface.bulkUpdate(
      'users',
      { role: 'STUDENT' },
      { school_id: SEEDED_PLAYER_IDS }
    );
    await queryInterface.bulkUpdate('users', { role: 'FACULTY' }, { school_id: 'FAC-0042' });
    await queryInterface.bulkUpdate(
      'users',
      { password_hash: null },
      { school_id: SEEDED_PLAYER_IDS }
    );
  },
};
