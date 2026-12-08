'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'PlayerAnswer',
    {
      player_answer_id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      player_id: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },
      question_id: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },
      choice_id: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },
      points: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      answered_at: {
        type: DataTypes.DATE,
        allowNull: false,
      },
    },
    {
      tableName: 'player_answers',
      timestamps: false,
    }
  );
