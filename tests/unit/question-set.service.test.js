jest.mock('../../src/repositories/question-set.repository', () => ({
  findAndCountAll: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
}));

const repository = require('../../src/repositories/question-set.repository');
const service = require('../../src/services/question-set.service');

beforeEach(() => jest.clearAllMocks());

test('lists question sets with supplied pagination options', async () => {
  const result = { rows: [], count: 0 };
  repository.findAndCountAll.mockResolvedValue(result);
  await expect(service.list({ page: 2, limit: 5 })).resolves.toBe(result);
  expect(repository.findAndCountAll).toHaveBeenCalledWith({ page: 2, limit: 5 });
});

test('returns not found for a missing question set', async () => {
  repository.findById.mockResolvedValue(null);
  await expect(service.get(99)).rejects.toMatchObject({
    status: 404,
    code: 'QUESTION_SET_NOT_FOUND',
  });
});

test('rejects updates by a host who does not own the set', async () => {
  repository.findById.mockResolvedValue({ question_set_id: 3, host_id: 8 });
  await expect(service.update(3, 7, { name: 'Updated Set' })).rejects.toMatchObject({
    status: 403,
  });
  expect(repository.update).not.toHaveBeenCalled();
});

test('updates a set owned by the caller', async () => {
  const set = { question_set_id: 3, host_id: 7 };
  repository.findById.mockResolvedValue(set);
  repository.update.mockResolvedValue({ ...set, name: 'Updated Set' });

  await service.update(3, 7, { name: 'Updated Set' });

  expect(repository.update).toHaveBeenCalledWith(set, { name: 'Updated Set' });
});

test('updates the cover and removes an owned set', async () => {
  const set = { question_set_id: 3, host_id: 7 };
  repository.findById.mockResolvedValue(set);
  repository.update.mockResolvedValue(set);

  await service.updateCover(3, 7, 'covers/set.png');
  await service.remove(3, 7);

  expect(repository.update).toHaveBeenCalledWith(set, { cover_path: 'covers/set.png' });
  expect(repository.remove).toHaveBeenCalledWith(set);
});
