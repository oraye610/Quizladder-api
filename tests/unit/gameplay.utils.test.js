const { pointsFor, bouncedPosition } = require('../../src/utils/gameplay');

test('points decay linearly from the server-controlled answer time', () => {
  expect(pointsFor({ base_points: 1000, time_limit_ms: 20_000 }, true, 10_000)).toBe(750);
});

test('a correct answer at zero elapsed time earns full points', () => {
  expect(pointsFor({ base_points: 1000, time_limit_ms: 20_000 }, true, 0)).toBe(1000);
});

test('a correct answer at the time limit earns half points', () => {
  expect(pointsFor({ base_points: 1000, time_limit_ms: 20_000 }, true, 20_000)).toBe(500);
});

test('wrong and late answers score zero', () => {
  const question = { base_points: 1000, time_limit_ms: 20_000 };
  expect(pointsFor(question, false, 1_000)).toBe(0);
  expect(pointsFor(question, true, 20_001)).toBe(0);
});

test('overshooting tile 100 bounces backward', () => {
  expect(bouncedPosition(98, 5)).toBe(97);
  expect(bouncedPosition(94, 6)).toBe(100);
});
