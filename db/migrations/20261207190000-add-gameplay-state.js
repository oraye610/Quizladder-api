'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('game_sessions', 'current_position', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
    await queryInterface.addColumn('game_sessions', 'question_started_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn('game_sessions', 'active_player_id', {
      type: Sequelize.BIGINT,
      allowNull: true,
      references: { model: 'players', key: 'player_id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });
    await queryInterface.addColumn('game_sessions', 'turn_started_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn('players', 'score', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });

    await queryInterface.removeConstraint('game_sessions', 'game_sessions_status_check');
    await queryInterface.addConstraint('game_sessions', {
      fields: ['status'],
      type: 'check',
      name: 'game_sessions_status_check',
      where: { status: ['WAITING', 'PLAYING', 'RUNNING', 'FINISHED'] },
    });
    await queryInterface.removeConstraint('turns', 'turns_event_amount_check');
    await queryInterface.addConstraint('turns', {
      fields: ['event_amount'],
      type: 'check',
      name: 'turns_event_amount_check',
      where: {
        [Sequelize.Op.or]: [
          { event_amount: null },
          { event_amount: { [Sequelize.Op.between]: [-6, 6] } },
        ],
      },
    });

    await queryInterface.createTable('player_answers', {
      player_answer_id: {
        type: Sequelize.BIGINT,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      player_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: { model: 'players', key: 'player_id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      question_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: { model: 'questions', key: 'question_id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      choice_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: { model: 'answers', key: 'answer_id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      points: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      answered_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addConstraint('player_answers', {
      fields: ['player_id', 'question_id'],
      type: 'unique',
      name: 'player_answers_player_id_question_id_key',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('player_answers');
    await queryInterface.removeConstraint('turns', 'turns_event_amount_check');
    await queryInterface.addConstraint('turns', {
      fields: ['event_amount'],
      type: 'check',
      name: 'turns_event_amount_check',
      where: {
        [Sequelize.Op.or]: [
          { event_amount: null },
          { event_amount: { [Sequelize.Op.between]: [-6, 2] } },
        ],
      },
    });
    await queryInterface.removeConstraint('game_sessions', 'game_sessions_status_check');
    await queryInterface.addConstraint('game_sessions', {
      fields: ['status'],
      type: 'check',
      name: 'game_sessions_status_check',
      where: { status: ['WAITING', 'PLAYING', 'FINISHED'] },
    });
    await queryInterface.removeColumn('players', 'score');
    await queryInterface.removeColumn('game_sessions', 'turn_started_at');
    await queryInterface.removeColumn('game_sessions', 'active_player_id');
    await queryInterface.removeColumn('game_sessions', 'question_started_at');
    await queryInterface.removeColumn('game_sessions', 'current_position');
  },
};
