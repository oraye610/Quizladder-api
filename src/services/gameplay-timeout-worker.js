'use strict';

const { sequelize } = require('../models');
const sessionRepository = require('../repositories/session.repository');
const gameplayService = require('./gameplay.service');
const { ANSWER_LIMIT_MS } = require('../utils/gameplay');

const { TURN_LIMIT_MS } = gameplayService;
const SWEEP_INTERVAL_MS = 1_000;

let interval = null;
let sweepInProgress = false;

async function sweepExpiredSessions(now = new Date()) {
  const sessionIds = await sessionRepository.findExpiredSessionIds(
    new Date(now.getTime() - TURN_LIMIT_MS),
    new Date(now.getTime() - ANSWER_LIMIT_MS)
  );
  let resolvedCount = 0;

  for (const { session_id: sessionId } of sessionIds) {
    await sequelize.transaction(async (transaction) => {
      const session = await sessionRepository.findById(sessionId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!session) return;

      const action = await gameplayService.resolveExpiredAction(session, transaction, now);
      if (action) resolvedCount += 1;
    });
  }

  return resolvedCount;
}

async function runSweep() {
  if (sweepInProgress) return;
  sweepInProgress = true;

  try {
    await sweepExpiredSessions();
  } catch (error) {
    console.error('Gameplay timeout sweep failed:', error);
  } finally {
    sweepInProgress = false;
  }
}

function start() {
  if (interval) return;
  void runSweep();
  interval = setInterval(runSweep, SWEEP_INTERVAL_MS);
  interval.unref();
}

function stop() {
  if (!interval) return;
  clearInterval(interval);
  interval = null;
}

module.exports = {
  start,
  stop,
  sweepExpiredSessions,
};
