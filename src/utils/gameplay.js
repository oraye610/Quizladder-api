'use strict';

const BASE_POINTS = 1000;
const ANSWER_LIMIT_MS = 15_000;

function pointsFor(question, isCorrect, elapsedMs) {
  if (!isCorrect) return 0;

  const limitMs = question.time_limit_ms || ANSWER_LIMIT_MS;
  const basePoints = question.base_points || BASE_POINTS;
  if (elapsedMs > limitMs) return 0;

  const elapsed = Math.max(0, elapsedMs);
  return Math.round(basePoints * (1 - elapsed / (2 * limitMs)));
}

function bouncedPosition(position, roll) {
  const destination = position + roll;
  return destination > 100 ? 100 - (destination - 100) : destination;
}

module.exports = {
  ANSWER_LIMIT_MS,
  pointsFor,
  bouncedPosition,
};
