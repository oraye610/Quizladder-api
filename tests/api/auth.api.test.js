const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

test('a seeded account can log in and read its profile', async () => {
  const login = await request(app)
    .post('/api/v1/auth/login')
    .send({ school_id: '2099-0002', password: 'QuizLadder-Demo-2026' });

  expect(login.status).toBe(200);
  expect(login.body.token_type).toBe('Bearer');
  expect(login.body.user).not.toHaveProperty('password_hash');

  const profile = await request(app)
    .get('/api/v1/auth/me')
    .set('Authorization', `Bearer ${login.body.token}`);
  expect(profile.status).toBe(200);
  expect(profile.body.user.school_id).toBe('2099-0002');
});

test('invalid registration input returns a structured 400', async () => {
  const response = await request(app)
    .post('/api/v1/auth/register')
    .send({ school_id: 'invalid', password: 'weak' });

  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe('VALIDATION_FAILED');
});

test('registration ignores a requested privileged role', async () => {
  const response = await request(app)
    .post('/api/v1/auth/register')
    .send({
      school_id: '2098-9981',
      full_name: 'HTTP Test Student',
      email: 'http.test.student@example.test',
      password: 'StrongPass123',
      role: 'ADMIN',
    });

  expect(response.status).toBe(201);
  expect(response.body.user.role).toBe('PLAYER');
  expect(response.body.user).not.toHaveProperty('password_hash');
});

test('missing and invalid credentials return the same unauthorized code', async () => {
  const missing = await request(app).get('/api/v1/auth/me');
  const token = await bearer('2099-0002');
  const invalid = await request(app)
    .get('/api/v1/auth/me')
    .set('Authorization', 'Bearer invalid-token');

  expect(missing.status).toBe(401);
  expect(missing.body.error.code).toBe('AUTH_REQUIRED');
  expect(invalid.status).toBe(401);
  expect(invalid.body.error.code).toBe('INVALID_TOKEN');
  expect(token).toContain('Bearer ');
});
