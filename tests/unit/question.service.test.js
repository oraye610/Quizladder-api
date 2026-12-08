jest.mock('../../src/models', () => ({
  sequelize: { transaction: jest.fn() },
}));
jest.mock('../../src/repositories/question-set.repository', () => ({
  findById: jest.fn(),
}));
jest.mock('../../src/repositories/question.repository', () => ({
  findAndCountAllBySet: jest.fn(),
  create: jest.fn(),
  findById: jest.fn(),
  findByIdAndSet: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
}));
jest.mock('../../src/repositories/answer.repository', () => ({
  createMany: jest.fn(),
  removeByQuestionId: jest.fn(),
}));
jest.mock('../../src/repositories/session.repository', () => ({
  countByQuestionSet: jest.fn(),
}));

const { sequelize } = require('../../src/models');
const questionSetRepository = require('../../src/repositories/question-set.repository');
const questionRepository = require('../../src/repositories/question.repository');
const answerRepository = require('../../src/repositories/answer.repository');
const sessionRepository = require('../../src/repositories/session.repository');
const service = require('../../src/services/question.service');

const transaction = {};

beforeEach(() => {
  jest.clearAllMocks();
  sequelize.transaction.mockImplementation((callback) => callback(transaction));
  questionSetRepository.findById.mockResolvedValue({ host_id: 7 });
  sessionRepository.countByQuestionSet.mockResolvedValue(0);
});

test('serializes choices for a host without changing their order', () => {
  expect(service.toJson({
    question_id: 1,
    question_text: 'Which?',
    choices: [
      { answer_id: 9, choice_index: 2, answer_text: 'B', is_correct: false },
      { answer_id: 8, choice_index: 1, answer_text: 'A', is_correct: true },
    ],
  })).toEqual({
    question_id: 1,
    question_text: 'Which?',
    choices: [
      { answer_id: 9, choice_index: 2, answer_text: 'B', is_correct: false },
      { answer_id: 8, choice_index: 1, answer_text: 'A', is_correct: true },
    ],
  });
});

test('does not list questions when the set does not exist', async () => {
  questionSetRepository.findById.mockResolvedValue(null);
  await expect(service.listForSet(8, { page: 1, limit: 10 })).rejects.toMatchObject({
    status: 404,
    code: 'QUESTION_SET_NOT_FOUND',
  });
});

test('creates a question and exactly the prepared choice rows transactionally', async () => {
  const question = { question_id: 20, question_text: 'Which?' };
  const saved = { ...question, choices: [] };
  questionRepository.create.mockResolvedValue(question);
  questionRepository.findById.mockResolvedValue(saved);

  await expect(service.createForSet(4, 7, {
    question_text: 'Which?',
    choices: [
      { answer_text: 'A', is_correct: true },
      { answer_text: 'B', is_correct: false },
    ],
  })).resolves.toBe(saved);

  expect(answerRepository.createMany).toHaveBeenCalledWith([
    { question_id: 20, choice_index: 1, answer_text: 'A', is_correct: true },
    { question_id: 20, choice_index: 2, answer_text: 'B', is_correct: false },
  ], transaction);
});

test('rejects editing a question set already used by a session', async () => {
  sessionRepository.countByQuestionSet.mockResolvedValue(1);
  await expect(service.createForSet(4, 7, {
    question_text: 'Which?',
    choices: [],
  })).rejects.toMatchObject({ status: 409, code: 'QUESTION_SET_IN_USE' });
  expect(questionRepository.create).not.toHaveBeenCalled();
});

test('updates question text and replaces choices inside one transaction', async () => {
  const question = { question_id: 20, question_text: 'Old text' };
  const updated = { question_id: 20, question_text: 'New text', choices: [] };
  questionRepository.findByIdAndSet.mockResolvedValue(question);
  questionRepository.findById.mockResolvedValue(updated);

  await expect(service.updateForSet(4, 20, 7, {
    question_text: 'New text',
    choices: [
      { answer_text: 'A', is_correct: false },
      { answer_text: 'B', is_correct: true },
    ],
  })).resolves.toBe(updated);

  expect(questionRepository.update).toHaveBeenCalledWith(
    question,
    { question_text: 'New text' },
    transaction
  );
  expect(answerRepository.removeByQuestionId).toHaveBeenCalledWith(20, transaction);
  expect(answerRepository.createMany).toHaveBeenLastCalledWith([
    { question_id: 20, choice_index: 1, answer_text: 'A', is_correct: false },
    { question_id: 20, choice_index: 2, answer_text: 'B', is_correct: true },
  ], transaction);
});

test('returns not found when the question is not in the requested set', async () => {
  questionRepository.findByIdAndSet.mockResolvedValue(null);
  await expect(service.deleteForSet(4, 99, 7)).rejects.toMatchObject({
    status: 404,
    code: 'QUESTION_NOT_FOUND',
  });
  expect(questionRepository.remove).not.toHaveBeenCalled();
});

test('deletes choices and the question transactionally', async () => {
  const question = { question_id: 20 };
  questionRepository.findByIdAndSet.mockResolvedValue(question);

  await service.deleteForSet(4, 20, 7);

  expect(answerRepository.removeByQuestionId).toHaveBeenCalledWith(20, transaction);
  expect(questionRepository.remove).toHaveBeenCalledWith(question, transaction);
});
