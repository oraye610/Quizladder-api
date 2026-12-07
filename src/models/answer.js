'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Answer',
    {
      answer_id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      question_id: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },
      choice_index: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      answer_text: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      is_correct: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
    },
    {
      tableName: 'answers',
      timestamps: false,
    }
  );
