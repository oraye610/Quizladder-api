const { app, request, bearer } = require('../setup/helpers');
const { User, sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

test('an admin can list users and a player cannot', async () => {
  const adminToken = await bearer('2099-0001');
  const playerToken = await bearer('2023-00123');

  const allowed = await request(app)
    .get('/api/v1/users')
    .set('Authorization', adminToken);
  const denied = await request(app)
    .get('/api/v1/users')
    .set('Authorization', playerToken);

  expect(allowed.status).toBe(200);
  expect(allowed.body.users.length).toBeGreaterThan(0);
  expect(denied.status).toBe(403);
  expect(denied.body.error.code).toBe('FORBIDDEN');
});

test('an admin cannot change their own role', async () => {
  const admin = await User.findOne({ where: { school_id: '2099-0001' } });
  const adminToken = await bearer('2099-0001');

  const response = await request(app)
    .patch(`/api/v1/users/${admin.user_id}/role`)
    .set('Authorization', adminToken)
    .send({ role: 'PLAYER' });

  expect(response.status).toBe(409);
  expect(response.body.error.code).toBe('CANNOT_CHANGE_OWN_ROLE');
});

test('an invalid role update returns a structured 400', async () => {
  const admin = await User.findOne({ where: { school_id: '2099-0001' } });
  const adminToken = await bearer('2099-0001');

  const response = await request(app)
    .patch(`/api/v1/users/${admin.user_id}/role`)
    .set('Authorization', adminToken)
    .send({ role: 'OWNER' });

  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe('VALIDATION_FAILED');
});
