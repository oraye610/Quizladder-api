
'use strict';

const { Sequelize, DataTypes } = require('sequelize');
const env = require('../config/env');
const dbConfig = require('../config/database')[env.nodeEnv];

const sequelizeOptions = { ...dbConfig };
delete sequelizeOptions.use_env_variable;
const sequelize = env.db.url
  ? new Sequelize(env.db.url, sequelizeOptions)
  : new Sequelize(
      dbConfig.database,
      dbConfig.username,
      dbConfig.password,
      sequelizeOptions
    );

// Models
const User = require('./user')(sequelize, DataTypes);
const QuestionSet = require('./question-set')(sequelize, DataTypes);
const Question = require('./question')(sequelize, DataTypes);
const Answer = require('./answer')(sequelize, DataTypes);
const Host = require('./host')(sequelize, DataTypes);
const Session = require('./session')(sequelize, DataTypes);
const Player = require('./player')(sequelize, DataTypes);
const Board = require('./board')(sequelize, DataTypes);
const Tile = require('./tile')(sequelize, DataTypes);
const Turn = require('./turn')(sequelize, DataTypes);
const PlayerAnswer = require('./player-answer')(sequelize, DataTypes);

// Host and Session
Host.hasMany(Session, { foreignKey: 'host_id' });
Session.belongsTo(Host, { foreignKey: 'host_id' });

// QuestionSet and Session
QuestionSet.hasMany(Session, { foreignKey: 'question_set_id' });
Session.belongsTo(QuestionSet, { foreignKey: 'question_set_id' });

// QuestionSet, Question, and Answer
QuestionSet.hasMany(Question, { foreignKey: 'question_set_id', as: 'questions' });
Question.belongsTo(QuestionSet, { foreignKey: 'question_set_id', as: 'question_set' });
Question.hasMany(Answer, { foreignKey: 'question_id', as: 'choices' });
Answer.belongsTo(Question, { foreignKey: 'question_id', as: 'question' });

// Board and Session
Board.hasOne(Session, { foreignKey: 'board_id' });
Session.belongsTo(Board, { foreignKey: 'board_id' });

// Board and Tile
Board.hasMany(Tile, { foreignKey: 'board_id' });
Tile.belongsTo(Board, { foreignKey: 'board_id' });

// Session and Player
Session.hasMany(Player, { foreignKey: 'session_id' });
Player.belongsTo(Session, { foreignKey: 'session_id' });

// User and Player
User.hasMany(Player, { foreignKey: 'user_id' });
Player.belongsTo(User, { foreignKey: 'user_id' });
Player.hasMany(PlayerAnswer, { foreignKey: 'player_id' });
PlayerAnswer.belongsTo(Player, { foreignKey: 'player_id' });
Question.hasMany(PlayerAnswer, { foreignKey: 'question_id' });
PlayerAnswer.belongsTo(Question, { foreignKey: 'question_id' });
Answer.hasMany(PlayerAnswer, { foreignKey: 'choice_id' });
PlayerAnswer.belongsTo(Answer, { foreignKey: 'choice_id' });
Session.hasMany(Turn, { foreignKey: 'session_id' });
Turn.belongsTo(Session, { foreignKey: 'session_id' });

User.hasOne(Host, { foreignKey: 'user_id' });
Host.belongsTo(User, { foreignKey: 'user_id' });

module.exports = {
  sequelize,
  Sequelize,
  DataTypes,
  User,
  QuestionSet,
  Question,
  Answer,
  Host,
  Session,
  Player,
  Board,
  Tile,
  Turn,
  PlayerAnswer,
};
