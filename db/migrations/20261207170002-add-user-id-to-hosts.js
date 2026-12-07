'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('hosts', 'user_id', {
      type: Sequelize.BIGINT,
      allowNull: true,
      references: { model: 'users', key: 'user_id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });
    await queryInterface.addConstraint('hosts', {
      fields: ['user_id'],
      type: 'unique',
      name: 'hosts_user_id_key',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint('hosts', 'hosts_user_id_key');
    await queryInterface.removeColumn('hosts', 'user_id');
  },
};
