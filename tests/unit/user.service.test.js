jest.mock('../../src/security/password', () => ({ hash: jest.fn() }));
jest.mock('../../src/repositories/user.repository', () => ({
  findAll: jest.fn(),
  findById: jest.fn(),
  findForLogin: jest.fn(),
  update: jest.fn(),
}));
jest.mock('../../src/repositories/host.repository', () => ({
  findByUserId: jest.fn(),
  findByUsername: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
}));

const password = require('../../src/security/password');
const userRepository = require('../../src/repositories/user.repository');
const hostRepository = require('../../src/repositories/host.repository');
const userService = require('../../src/services/user.service');

beforeEach(() => jest.clearAllMocks());

test('lists users from the repository', async () => {
  const users = [{ user_id: 1 }];
  userRepository.findAll.mockResolvedValue(users);
  await expect(userService.list()).resolves.toBe(users);
});

test('prevents an administrator from changing their own role', async () => {
  await expect(userService.changeRole(4, 'HOST', { user_id: 4 }))
    .rejects.toMatchObject({ status: 409, code: 'CANNOT_CHANGE_OWN_ROLE' });
  expect(userRepository.findById).not.toHaveBeenCalled();
});

test('returns not found when the target account does not exist', async () => {
  userRepository.findById.mockResolvedValue(null);
  await expect(userService.changeRole(99, 'PLAYER', { user_id: 4 }))
    .rejects.toMatchObject({ status: 404, code: 'USER_NOT_FOUND' });
});

test('creates a linked host profile when promoting a user to HOST', async () => {
  const user = { user_id: 5, school_id: '2026-0005' };
  userRepository.findById.mockResolvedValue(user);
  hostRepository.findByUserId.mockResolvedValue(null);
  hostRepository.findByUsername.mockResolvedValue(null);
  userRepository.findForLogin.mockResolvedValue({ password_hash: 'existing-hash' });
  userRepository.update.mockResolvedValue({ ...user, role: 'HOST' });

  await userService.changeRole(5, 'HOST', { user_id: 4 });

  expect(hostRepository.create).toHaveBeenCalledWith({
    user_id: 5,
    username: user.school_id,
    password_hash: 'existing-hash',
  });
  expect(userRepository.update).toHaveBeenCalledWith(user, { role: 'HOST' });
  expect(password.hash).not.toHaveBeenCalled();
});
