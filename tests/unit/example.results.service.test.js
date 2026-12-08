// UNIT tests for the Hub results rules.
jest.mock('../../src/repositories/results.repository', () => ({
  findFinishedGamePlayers: jest.fn(),
}));

const resultsRepository = require('../../src/repositories/results.repository');
const { rankPlayers } = require('../../src/services/results.service');
const resultsService = require('../../src/services/results.service');

const p = (nickname, score, completed = true) => ({ nickname, score, completed });

test('equal scores share a rank, and the next rank skips', () => {
  const ranked = rankPlayers([p('Rina', 6824), p('Dale', 3900), p('Pao', 3900), p('Ana', 100)]);
  expect(ranked.map((r) => [r.nickname, r.rank])).toEqual([['Rina', 1], ['Dale', 2], ['Pao', 2], ['Ana', 4]]);
});

test('a player who did not complete the game has no rank', () => {
  const ranked = rankPlayers([p('Rina', 100), p('Lia', 9000, false)]);
  expect(ranked.find((r) => r.nickname === 'Lia').rank).toBeNull();
  expect(ranked.find((r) => r.nickname === 'Rina').rank).toBe(1);
});

test('finished game rows are grouped, converted, and ordered by end time', async () => {
  resultsRepository.findFinishedGamePlayers.mockResolvedValue([
    {
      session_code: '222222',
      started_at: '2026-01-02T00:00:00Z',
      ended_at: '2026-01-02T01:00:00Z',
      school_id: '2026-0002',
      nickname: 'Bee',
      score: '500',
      completed: true,
    },
    {
      session_code: '111111',
      started_at: '2026-01-01T00:00:00Z',
      ended_at: '2026-01-01T01:00:00Z',
      school_id: '2026-0001',
      nickname: 'Ari',
      score: '900',
      completed: true,
    },
  ]);

  const games = await resultsService.listFinishedGames();

  expect(games.map((game) => game.session_code)).toEqual(['111111', '222222']);
  expect(games[0].players[0]).toMatchObject({
    school_id: '2026-0001',
    score: 900,
    completed: true,
    rank: 1,
  });
  expect(games[0].podium).toHaveLength(1);
});
