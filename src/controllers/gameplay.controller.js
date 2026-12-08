'use strict';

const { matchedData } = require('express-validator');
const gameplayService = require('../services/gameplay.service');

async function getQuestion(req, res) {
  const question = await gameplayService.getQuestion(req.params.code, req.user);
  return res.status(200).json({ data: question });
}

async function roll(req, res) {
  const result = await gameplayService.roll(req.params.code, req.user);
  return res.status(200).json({ data: result });
}

async function answer(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  const result = await gameplayService.answer(req.params.code, req.user, data);
  return res.status(200).json({ data: result });
}

async function punish(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  const result = await gameplayService.punish(req.params.code, req.user, data);
  return res.status(200).json({ data: result });
}

async function leaderboard(req, res) {
  const { limit = 10 } = matchedData(req, { locations: ['query'] });
  const players = await gameplayService.leaderboard(req.params.code, limit);
  return res.status(200).json({ data: players });
}

module.exports = { getQuestion, roll, answer, punish, leaderboard };
