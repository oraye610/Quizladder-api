# API reference: Quizladder API 1.0.0

Generated from `src/docs/openapi.yaml` by `npm run docs:api`. Base URL: `/api/v1`. Try every endpoint in Swagger UI at `/api/v1/docs/`.

Every error answers `{ "error": { "code": "...", "message": "..." } }`. "Login" means the header `Authorization: Bearer <token>`.

## Hub Contract

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/health` | Check API and database health | nothing | 200, 500, 503 |
| GET | `/game-info` | Get the game card shown by the Hub | nothing | 200, 500 |
| GET | `/results` | List finished games, player results, and podiums | X-Hub-Key | 200, 400, 401, 500 |

## Accounts

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/auth/register` | Register a PLAYER account | nothing | 201, 400, 409, 500 |
| POST | `/auth/login` | Exchange a school ID and password for a JWT | nothing | 200, 400, 401, 500 |
| GET | `/auth/me` | Get the authenticated account | login | 200, 401, 500 |
| GET | `/users` | List user accounts (ADMIN only) | login | 200, 401, 403, 500 |
| PATCH | `/users/{id}/role` | Change a user's role (ADMIN only) | login | 200, 400, 401, 403, 404, 409, 500 |

## Question Sets

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/question-sets` | List and search the host's question sets | login | 200, 400, 401, 403, 500 |
| POST | `/question-sets` | Create a question set for the authenticated host | login | 201, 400, 401, 403, 409, 500 |
| GET | `/question-sets/{id}` | Read a question set | login | 200, 400, 401, 403, 404, 500 |
| PATCH | `/question-sets/{id}` | Rename an owned question set | login | 200, 400, 401, 403, 404, 409, 500 |
| DELETE | `/question-sets/{id}` | Delete an owned question set | login | 204, 400, 401, 403, 404, 409, 500 |
| GET | `/question-sets/{id}/questions` | List questions in a set | login | 200, 400, 401, 403, 404, 500 |
| POST | `/question-sets/{id}/questions` | Add a question with exactly four choices | login | 201, 400, 401, 403, 404, 409, 500 |
| PATCH | `/question-sets/{id}/questions/{questionId}` | Update an owned question or replace its choices | login | 200, 400, 401, 403, 404, 409, 500 |
| DELETE | `/question-sets/{id}/questions/{questionId}` | Delete a question and its choices | login | 204, 400, 401, 403, 404, 409, 500 |
| PUT | `/question-sets/{id}/cover` | Upload or replace a question-set cover | login | 200, 400, 401, 403, 404, 413, 500 |

## Sessions

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/sessions` | Create a waiting game session | login | 201, 400, 401, 403, 404, 409, 500 |
| GET | `/sessions/{code}` | Read a session by join code | nothing | 200, 400, 404, 500 |
| PATCH | `/sessions/{code}` | Start or finish a game, or advance to the next question | login | 200, 400, 401, 403, 404, 409, 500 |

## Players

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/sessions/{code}/players` | List players seated in a session | nothing | 200, 400, 404, 500 |
| POST | `/sessions/{code}/players` | Join a waiting session with a nickname | login | 200, 201, 400, 401, 403, 404, 409, 500 |

## Gameplay

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/sessions/{code}/roll` | Roll the server-controlled six-sided die | login | 200, 400, 401, 403, 404, 409, 500 |
| GET | `/sessions/{code}/question` | Read the current question without answer correctness | login | 200, 400, 401, 403, 404, 409, 500 |
| POST | `/sessions/{code}/answers` | Submit an answer and receive server-calculated points | login | 200, 400, 401, 403, 404, 409, 500 |
| POST | `/sessions/{code}/punishments` | Apply a pending punishment to another player | login | 200, 400, 401, 403, 404, 409, 500 |
| GET | `/sessions/{code}/leaderboard` | List standings by finish order and score | nothing | 200, 400, 404, 500 |

## Documentation

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/openapi.json` | Get the OpenAPI 3 specification as JSON | nothing | 200, 500 |
| GET | `/docs/` | Open interactive Swagger UI | nothing | 200, 500 |

