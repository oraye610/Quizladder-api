const { app, request, bearer } = require('../setup/helpers');
const { Host, QuestionSet, User, sequelize } = require('../../src/models');

let hostToken;
let playerTokens;
let questionSetId;
let code;

afterAll(() => sequelize.close());

async function createSession() {
  const response = await request(app)
    .post('/api/v1/sessions')
    .set('Authorization', hostToken)
    .send({ question_set_id: questionSetId });
  if (response.status !== 201) throw new Error(`session setup failed: ${response.status}`);
  code = response.body.data.join_code;
}

beforeAll(async () => {
  hostToken = await bearer('2099-0002');
  playerTokens = await Promise.all([
    '2023-00123', '2023-00456', '2023-00789', '2024-00111', '2024-00222',
  ].map((schoolId) => bearer(schoolId)));

  const user = await User.findOne({ where: { school_id: '2099-0002' } });
  const host = await Host.findOne({ where: { user_id: user.user_id } });
  const questionSet = await QuestionSet.findOne({
    where: { host_id: host.host_id },
    order: [['question_set_id', 'ASC']],
  });
  questionSetId = questionSet.question_set_id;
});

beforeEach(createSession);

test('a seated player can join, rejoin, and read the player list', async () => {
  const first = await request(app)
    .post(`/api/v1/sessions/${code}/players`)
    .set('Authorization', playerTokens[0])
    .send({ nickname: 'First' });
  const rejoin = await request(app)
    .post(`/api/v1/sessions/${code}/players`)
    .set('Authorization', playerTokens[0])
    .send({ nickname: 'First' });
  const list = await request(app).get(`/api/v1/sessions/${code}/players`);

  expect(first.status).toBe(201);
  expect(first.body.data.avatar_color).toBe('RED');
  expect(rejoin.status).toBe(200);
  expect(list.status).toBe(200);
  expect(list.body.data).toHaveLength(1);
});

test('joining requires a player account and a valid nickname', async () => {
  const anonymous = await request(app)
    .post(`/api/v1/sessions/${code}/players`)
    .send({ nickname: 'Rae' });
  const host = await request(app)
    .post(`/api/v1/sessions/${code}/players`)
    .set('Authorization', hostToken)
    .send({ nickname: 'Rae' });
  const invalid = await request(app)
    .post(`/api/v1/sessions/${code}/players`)
    .set('Authorization', playerTokens[0])
    .send({ nickname: ' ' });

  expect(anonymous.status).toBe(401);
  expect(anonymous.body.error.code).toBe('AUTH_REQUIRED');
  expect(host.status).toBe(403);
  expect(host.body.error.code).toBe('FORBIDDEN');
  expect(invalid.status).toBe(400);
  expect(invalid.body.error.code).toBe('VALIDATION_FAILED');
});

test('a waiting session accepts four players and rejects a fifth', async () => {
  const responses = [];
  for (let i = 0; i < 4; i += 1) {
    responses.push(await request(app)
      .post(`/api/v1/sessions/${code}/players`)
      .set('Authorization', playerTokens[i])
      .send({ nickname: `Player ${i}` }));
  }
  const full = await request(app)
    .post(`/api/v1/sessions/${code}/players`)
    .set('Authorization', playerTokens[4])
    .send({ nickname: 'Player 5' });

  expect(responses.map((response) => response.status)).toEqual([201, 201, 201, 201]);
  expect(full.status).toBe(409);
  expect(full.body.error.code).toBe('SESSION_FULL');
});

test('a new player cannot join after the host starts the session', async () => {
  await request(app)
    .post(`/api/v1/sessions/${code}/players`)
    .set('Authorization', playerTokens[0])
    .send({ nickname: 'First' });
  await request(app)
    .post(`/api/v1/sessions/${code}/players`)
    .set('Authorization', playerTokens[1])
    .send({ nickname: 'Second' });
  const started = await request(app)
    .patch(`/api/v1/sessions/${code}`)
    .set('Authorization', hostToken)
    .send({ status: 'RUNNING' });
  const rejected = await request(app)
    .post(`/api/v1/sessions/${code}/players`)
    .set('Authorization', playerTokens[2])
    .send({ nickname: 'Late Player' });

  expect(started.status).toBe(200);
  expect(rejected.status).toBe(409);
  expect(rejected.body.error.code).toBe('SESSION_NOT_JOINABLE');
});
