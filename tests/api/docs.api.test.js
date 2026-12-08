const { app, request } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

const expectedOperations = [
  ['get', '/health'],
  ['get', '/game-info'],
  ['get', '/results'],
  ['post', '/auth/register'],
  ['post', '/auth/login'],
  ['get', '/auth/me'],
  ['get', '/users'],
  ['patch', '/users/{id}/role'],
  ['get', '/question-sets'],
  ['post', '/question-sets'],
  ['get', '/question-sets/{id}'],
  ['get', '/question-sets/{id}/questions'],
  ['post', '/question-sets/{id}/questions'],
  ['patch', '/question-sets/{id}/questions/{questionId}'],
  ['delete', '/question-sets/{id}/questions/{questionId}'],
  ['put', '/question-sets/{id}/cover'],
  ['patch', '/question-sets/{id}'],
  ['delete', '/question-sets/{id}'],
  ['post', '/sessions'],
  ['get', '/sessions/{code}'],
  ['patch', '/sessions/{code}'],
  ['get', '/sessions/{code}/players'],
  ['post', '/sessions/{code}/players'],
  ['post', '/sessions/{code}/roll'],
  ['get', '/sessions/{code}/question'],
  ['post', '/sessions/{code}/answers'],
  ['post', '/sessions/{code}/punishments'],
  ['get', '/sessions/{code}/leaderboard'],
  ['get', '/openapi.json'],
  ['get', '/docs/'],
];

test('OpenAPI describes every route with a summary and responses', async () => {
  const response = await request(app).get('/api/v1/openapi.json');
  const spec = response.body;

  expect(response.status).toBe(200);
  expect(spec.openapi).toMatch(/^3\./);
  expect(spec.info.title).toBe('Quizladder API');
  expect(spec.info.version).toBe(require('../../package.json').version);

  const documentedOperations = Object.entries(spec.paths).flatMap(([path, pathItem]) =>
    Object.keys(pathItem)
      .filter((method) => ['get', 'post', 'put', 'patch', 'delete'].includes(method))
      .map((method) => [method, path])
  );
  expect(documentedOperations).toHaveLength(expectedOperations.length);

  for (const [method, path] of expectedOperations) {
    const operation = spec.paths[path] && spec.paths[path][method];
    expect(operation).toBeDefined();
    expect(operation.summary).toEqual(expect.any(String));
    expect(Object.keys(operation.responses).length).toBeGreaterThan(0);
    for (const response of Object.values(operation.responses)) {
      expect(response.description || response.$ref).toBeTruthy();
    }
  }
});

test('Swagger UI is available without authentication', async () => {
  const response = await request(app).get('/api/v1/docs/');

  expect(response.status).toBe(200);
  expect(response.text).toMatch(/swagger/i);
});
