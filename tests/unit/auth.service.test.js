jest.mock('../../src/security/password', () => ({
  hash: jest.fn(),
  matches: jest.fn(),
}));
jest.mock('../../src/security/token', () => ({
  issue: jest.fn(),
}));
jest.mock('../../src/repositories/user.repository', () => ({
  create: jest.fn(),
  findForLogin: jest.fn(),
}));

const password = require('../../src/security/password');
const token = require('../../src/security/token');
const userRepository = require('../../src/repositories/user.repository');
const authService = require('../../src/services/auth.service');

beforeEach(() => jest.clearAllMocks());

test('register hashes the password and always creates a PLAYER', async () => {
  const user = { user_id: 7, role: 'PLAYER' };
  password.hash.mockResolvedValue('hashed');
  userRepository.create.mockResolvedValue(user);

  await expect(authService.register({
    school_id: '2026-0010',
    full_name: 'Test Student',
    email: 'student@example.test',
    password: 'StrongPass123',
    role: 'ADMIN',
  })).resolves.toBe(user);

  expect(userRepository.create).toHaveBeenCalledWith({
    school_id: '2026-0010',
    full_name: 'Test Student',
    email: 'student@example.test',
    role: 'PLAYER',
    password_hash: 'hashed',
  });
});

test('login returns a token and user after valid credentials', async () => {
  const user = { user_id: 4, school_id: '2026-0004', password_hash: 'hash' };
  userRepository.findForLogin.mockResolvedValue(user);
  password.matches.mockResolvedValue(true);
  token.issue.mockReturnValue('jwt');

  await expect(authService.login({ school_id: user.school_id, password: 'secret' }))
    .resolves.toEqual({ token: 'jwt', user });
});

test('unknown and wrong-password logins use the same unauthorized error', async () => {
  password.matches.mockResolvedValue(false);
  const outcomes = [];
  for (const user of [null, { password_hash: 'hash' }]) {
    userRepository.findForLogin.mockResolvedValue(user);
    try {
      await authService.login({ school_id: '2026-0004', password: 'wrong' });
    } catch (error) {
      outcomes.push({ status: error.status, code: error.code, message: error.message });
    }
  }

  expect(outcomes).toHaveLength(2);
  expect(outcomes[0]).toEqual(outcomes[1]);
  expect(outcomes[0]).toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
});
