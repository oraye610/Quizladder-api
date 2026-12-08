const { app, request, bearer } = require('../setup/helpers');
const { Host, QuestionSet, User, sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

async function findSetFor(schoolId) {
  const user = await User.findOne({ where: { school_id: schoolId } });
  const host = await Host.findOne({ where: { user_id: user.user_id } });
  return QuestionSet.findOne({
    where: { host_id: host.host_id },
    order: [['question_set_id', 'ASC']],
  });
}

test('a host can list and read an owned question set', async () => {
  const token = await bearer('2099-0002');
  const questionSet = await findSetFor('2099-0002');

  const listed = await request(app)
    .get('/api/v1/question-sets')
    .set('Authorization', token);
  const read = await request(app)
    .get(`/api/v1/question-sets/${questionSet.question_set_id}?include=questions`)
    .set('Authorization', token);

  expect(listed.status).toBe(200);
  expect(read.status).toBe(200);
  expect(read.body.questions.length).toBeGreaterThan(0);
});

test('question-set routes reject missing and wrong-role callers', async () => {
  const missing = await request(app).get('/api/v1/question-sets');
  const playerToken = await bearer('2023-00123');
  const wrongRole = await request(app)
    .get('/api/v1/question-sets')
    .set('Authorization', playerToken);

  expect(missing.status).toBe(401);
  expect(missing.body.error.code).toBe('AUTH_REQUIRED');
  expect(wrongRole.status).toBe(403);
  expect(wrongRole.body.error.code).toBe('FORBIDDEN');
});

test('a host cannot read another host’s set, and missing sets return 404', async () => {
  const secondHostToken = await bearer('2099-0003');
  const ownerSet = await request(app)
    .post('/api/v1/question-sets')
    .set('Authorization', secondHostToken)
    .send({ name: 'Other Owner Set' });
  const otherHostToken = await bearer('2099-0002');

  const forbidden = await request(app)
    .patch(`/api/v1/question-sets/${ownerSet.body.question_set_id}`)
    .set('Authorization', otherHostToken)
    .send({ name: 'Attempted Rename' });
  const missing = await request(app)
    .get('/api/v1/question-sets/999999')
    .set('Authorization', otherHostToken);

  expect(forbidden.status).toBe(403);
  expect(forbidden.body.error.code).toBe('FORBIDDEN');
  expect(missing.status).toBe(404);
  expect(missing.body.error.code).toBe('QUESTION_SET_NOT_FOUND');
});

test('hosts can create a set and validation rejects an empty name', async () => {
  const token = await bearer('2099-0002');
  const invalid = await request(app)
    .post('/api/v1/question-sets')
    .set('Authorization', token)
    .send({ name: '  ' });
  const created = await request(app)
    .post('/api/v1/question-sets')
    .set('Authorization', token)
    .send({ name: 'HTTP Created Set' });

  expect(invalid.status).toBe(400);
  expect(invalid.body.error.code).toBe('VALIDATION_FAILED');
  expect(created.status).toBe(201);
  expect(created.body.name).toBe('HTTP Created Set');
});

test('a host can create a question with four validated choices', async () => {
  const token = await bearer('2099-0002');
  const questionSet = await request(app)
    .post('/api/v1/question-sets')
    .set('Authorization', token)
    .send({ name: 'Question Create Set' });
  expect(questionSet.status).toBe(201);

  const response = await request(app)
    .post(`/api/v1/question-sets/${questionSet.body.question_set_id}/questions`)
    .set('Authorization', token)
    .send({
      question_text: 'Which choice is correct?',
      choices: [
        { answer_text: 'First', is_correct: true },
        { answer_text: 'Second', is_correct: false },
        { answer_text: 'Third', is_correct: false },
        { answer_text: 'Fourth', is_correct: false },
      ],
    });

  expect(response.status).toBe(201);
  expect(response.body.data.choices).toHaveLength(4);
});
