jest.mock('../../src/repositories/health.repository', () => ({
  ping: jest.fn(),
}));

const healthRepository = require('../../src/repositories/health.repository');
const service = require('../../src/services/health.service');

afterEach(() => jest.clearAllMocks());

test('reports the database as up when ping succeeds', async () => {
  healthRepository.ping.mockResolvedValue();
  await expect(service.checkDatabase()).resolves.toBe('up');
});

test('reports the database as down when ping fails', async () => {
  healthRepository.ping.mockRejectedValue(new Error('offline'));
  await expect(service.checkDatabase()).resolves.toBe('down');
});
