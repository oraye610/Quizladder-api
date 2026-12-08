const { app, request, bearer } = require('../setup/helpers');
const {
  Answer,
  Host,
  Question,
  QuestionSet,
  User,
  sequelize,
} = require('../../src/models');

let hostToken;
let playerToken;
let secondPlayerToken;
let outsiderToken;
let questionSetId;
let questions;

afterAll(() => sequelize.close());

async function createSession(joinPlayers = true) {
  const created = await request(app)
    .post('/api/v1/sessions')
    .set('Authorization', hostToken)
    .send({ question_set_id: questionSetId });
  if (created.status !== 201) throw new Error(`session setup failed: ${created.status}`);

  const code = created.body.data.join_code;
  if (joinPlayers) {
    await request(app).post(`/api/v1/sessions/${code}/players`)
      .set('Authorization', playerToken).send({ nickname: 'First Player' });
    await request(app).post(`/api/v1/sessions/${code}/players`)
      .set('Authorization', secondPlayerToken).send({ nickname: 'Second Player' });
  }
  return code;
}

async function startSession(code) {
  return request(app)
    .patch(`/api/v1/sessions/${code}`)
    .set('Authorization', hostToken)
    .send({ status: 'RUNNING' });
}

beforeAll(async () => {
  hostToken = await bearer('2099-0002');
  playerToken = await bearer('2023-00123');
  secondPlayerToken = await bearer('2023-00456');
  outsiderToken = await bearer('2023-00789');

  const hostUser = await User.findOne({ where: { school_id: '2099-0002' } });
  const host = await Host.findOne({ where: { user_id: hostUser.user_id } });
  const questionSet = await QuestionSet.findOne({
    where: { host_id: host.host_id },
    order: [['question_set_id', 'ASC']],
  });
  questionSetId = questionSet.question_set_id;
  questions = await Question.findAll({
    where: { question_set_id: questionSetId },
    order: [['question_id', 'ASC']],
    limit: 2,
  });
});

let code;
beforeEach(async () => {
  code = await createSession();
});

test('a host can create a session and the public can read it', async () => {
  const response = await request(app)
    .post('/api/v1/sessions')
    .set('Authorization', hostToken)
    .send({ question_set_id: questionSetId });

  expect(response.status).toBe(201);
  expect(response.body.data.status).toBe('WAITING');
  const read = await request(app).get(`/api/v1/sessions/${response.body.data.join_code}`);
  expect(read.status).toBe(200);
  expect(read.body.data.session_id).toBe(response.body.data.session_id);
});

test('session creation enforces authentication and host role', async () => {
  const anonymous = await request(app)
    .post('/api/v1/sessions')
    .send({ question_set_id: questionSetId });
  const player = await request(app)
    .post('/api/v1/sessions')
    .set('Authorization', playerToken)
    .send({ question_set_id: questionSetId });

  expect(anonymous.status).toBe(401);
  expect(anonymous.body.error.code).toBe('AUTH_REQUIRED');
  expect(player.status).toBe(403);
  expect(player.body.error.code).toBe('FORBIDDEN');
});

test('missing sessions and malformed join codes return structured errors', async () => {
  const missing = await request(app).get('/api/v1/sessions/999999');
  const malformed = await request(app).get('/api/v1/sessions/not-a-code');

  expect(missing.status).toBe(404);
  expect(missing.body.error.code).toBe('SESSION_NOT_FOUND');
  expect(malformed.status).toBe(400);
  expect(malformed.body.error.code).toBe('VALIDATION_FAILED');
});

test('a game cannot start until at least two players are seated', async () => {
  const emptyCode = await createSession(false);
  const response = await startSession(emptyCode);

  expect(response.status).toBe(409);
  expect(response.body.error.code).toBe('NOT_ENOUGH_PLAYERS');
});

test('a host starts the game at question one and cannot skip a question', async () => {
  const started = await startSession(code);
  expect(started.status).toBe(200);
  expect(started.body.data.status).toBe('RUNNING');
  expect(started.body.data.current_position).toBe(1);
  expect(started.body.data.question_started_at).toBeTruthy();

  const skipped = await request(app)
    .patch(`/api/v1/sessions/${code}`)
    .set('Authorization', hostToken)
    .send({ current_position: 3 });
  expect(skipped.status).toBe(409);
  expect(skipped.body.error.code).toBe('NOT_NEXT_QUESTION');
});

test('question reads require a running game and never expose correctness', async () => {
  const waiting = await request(app)
    .get(`/api/v1/sessions/${code}/question`)
    .set('Authorization', playerToken);
  expect(waiting.status).toBe(409);
  expect(waiting.body.error.code).toBe('GAME_NOT_RUNNING');

  await startSession(code);
  const current = await request(app)
    .get(`/api/v1/sessions/${code}/question`)
    .set('Authorization', playerToken);

  expect(current.status).toBe(200);
  expect(current.body.data.question_id).toBe(questions[0].question_id);
  expect(current.body.data.choices.length).toBe(4);
  expect(JSON.stringify(current.body)).not.toContain('is_correct');
});

test('answers reject non-seated callers, stale questions, and choices from another question', async () => {
  await startSession(code);
  const correct = await Answer.findOne({
    where: { question_id: questions[0].question_id, is_correct: true },
  });
  const foreignChoice = await Answer.findOne({
    where: { question_id: questions[1].question_id },
  });

  const notSeated = await request(app)
    .post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', outsiderToken)
    .send({ question_id: questions[0].question_id, choice_id: correct.answer_id });
  const stale = await request(app)
    .post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', playerToken)
    .send({ question_id: questions[1].question_id, choice_id: foreignChoice.answer_id });
  const wrongChoice = await request(app)
    .post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', playerToken)
    .send({ question_id: questions[0].question_id, choice_id: foreignChoice.answer_id });

  expect(notSeated.status).toBe(403);
  expect(notSeated.body.error.code).toBe('FORBIDDEN');
  expect(stale.status).toBe(409);
  expect(stale.body.error.code).toBe('NOT_CURRENT_QUESTION');
  expect(wrongChoice.status).toBe(400);
  expect(wrongChoice.body.error.code).toBe('CHOICE_NOT_IN_QUESTION');
});

test('an answer can be submitted once and a duplicate returns 409', async () => {
  await startSession(code);
  const correct = await Answer.findOne({
    where: { question_id: questions[0].question_id, is_correct: true },
  });
  const payload = {
    question_id: questions[0].question_id,
    choice_id: correct.answer_id,
  };
  const first = await request(app)
    .post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', playerToken)
    .send(payload);
  const duplicate = await request(app)
    .post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', playerToken)
    .send(payload);

  expect(first.status).toBe(200);
  expect(first.body.data.correct).toBe(true);
  expect(duplicate.status).toBe(409);
  expect(duplicate.body.error.code).toBe('ALREADY_ANSWERED');
});

test('leaderboard validates its limit and returns the seated players', async () => {
  const invalid = await request(app).get(`/api/v1/sessions/${code}/leaderboard?limit=0`);
  const valid = await request(app).get(`/api/v1/sessions/${code}/leaderboard?limit=10`);

  expect(invalid.status).toBe(400);
  expect(invalid.body.error.code).toBe('VALIDATION_FAILED');
  expect(valid.status).toBe(200);
  expect(valid.body.data).toHaveLength(2);
});
