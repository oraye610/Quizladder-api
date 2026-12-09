# Quizladder API

Backend API for **Quizladder**, a tournament game for the SorSU Bulan Campus library.
CS 313 Software Engineering 1, A.Y. 2026-2027.

- Developer: Ronnel F. Oraye(oraye610), BSCS 3-1
- Group and game concept: Group 8

This is my own build of my group's game concept. Every commit in this repository was made by me, with Git, on my own computer or in my own Codespace.

[![CS 313 check](https://github.com/oraye610/Quizladder-api/actions/workflows/check.yml/badge.svg)](https://github.com/oraye610/Quizladder-api/actions/workflows/check.yml)

Live API:
https://quizladder-api-ronnel-oraye.onrender.com/api/v1

[API documentation](https://quizladder-api-ronnel-oraye.onrender.com/api/v1/docs/)

Project portfolio: [Technical specification](docs/technical-spec.md) ·
[User guide](docs/user-guide.md) · [API reference](docs/api-reference.md) ·
[Data dictionary](docs/data-dictionary.md) ·
[SE2 handoff](docs/se2-handoff.md) · [Diagrams](docs/diagrams/README.md)

## Tech stack

| Layer | Tool |
|---|---|
| Runtime | Node.js 22 LTS or newer |
| Web framework | Express 5 |
| Database | PostgreSQL 16 or newer |
| ORM and migrations | Sequelize 6 with sequelize-cli |

## Setup

```
git clone https://github.com/oraye610/Quizladder-api.git
cd Quizladder-api
npm install
```

Copy `.env.example` to `.env`. For a local PostgreSQL database, fill in the `DB_*`
values; for a managed database, set `DATABASE_URL` instead. Set `DB_SSL=true` only
when the database provider requires TLS.

```
npm run db:create     (first time only)
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

## Environment variables

| Key | Example | Purpose |
|---|---|---|
| NODE_ENV | development | Which config block to use |
| PORT | 3001 | Port the API listens on (the library assigns the final port at deployment) |
| DB_HOST | 127.0.0.1 | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | your_game_slug | Database name: your game slug, with underscores |
| DB_USER | postgres | Database user |
| DB_PASSWORD | (your own) | Database password. Never commit this. |
| DATABASE_URL | (provider URL) | PostgreSQL connection URL; used instead of the `DB_*` connection values outside tests. Never commit this. |
| TEST_DATABASE_URL | (optional) | Dedicated test database URL; its database name must end in `_test`. |
| DB_SSL | false | Enable PostgreSQL TLS when set to `true`. |
| HUB_API_KEY | dev-hub-key | Key the Library Game Hub sends to read results. The library gives the real one at deployment. |

When `NODE_ENV=test`, local `DB_*` settings target `<DB_NAME>_test`; the API
will not fall back to `DATABASE_URL`. If using URL-based test configuration, set
`TEST_DATABASE_URL` to a separate database whose name ends in `_test`.

## Deploying to Render

Create a new Blueprint in Render and connect this repository; Render will read
[`render.yaml`](render.yaml) to create the web service and managed PostgreSQL
database. The service runs `npm run start:render`, which applies migrations,
creates the initial admin if `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` are
configured, and starts the API. It does not load demo seed data.

Set `HUB_API_KEY`, `CORS_ORIGINS`, `ADMIN_SCHOOL_ID`, and `ADMIN_PASSWORD` in
the Render dashboard when prompted. Keep their values out of this repository.

## Tests

Run the Jest suite with `npm test`, or generate line-coverage output with
`npm run test:coverage`. Jest rebuilds and seeds its isolated test database
before each run. Local `DB_*` settings use `<DB_NAME>_test`; when using a
connection URL, set `TEST_DATABASE_URL` to a separate database whose name ends
in `_test`. Never point test configuration at a database containing user data.

## Endpoints (Hub Contract v1.2)

Base URL: `http://localhost:3001/api/v1`

| Method | Path | Purpose | Success |
|---|---|---|---|
| GET | /health | Is the API up and can it reach the database? | 200 (503 when the database is down) |
| GET | /game-info | Slug, name, group, developer, description, player limits, version | 200 |
| GET | /results | Finished games, every player, and the top 3. Needs the `X-Hub-Key` header. Optional `?since=` | 200 (401 without the key) |

### Module 1 — Question Sets

| HTTP Method | Endpoint | Authorized Caller | Description |
|---|---|---|---|
| POST | `/question-sets` | Host | Create a question set |
| GET | `/question-sets` | Host | List question sets |
| GET | `/question-sets/:id` | Host | Get a question set |
| PATCH | `/question-sets/:id` | Owner Host | Update a question set |

### Module 2 — Sessions and Players

| HTTP Method | Endpoint | Authorized Caller | Description |
|---|---|---|---|
| POST | `/sessions` | Host | Create a game session |
| GET | `/sessions/:code` | Public / Any caller | Read a game using its join code |
| PATCH | `/sessions/:code` | Host | Start/finish a game or advance exactly one question |
| POST | `/sessions/:code/players` | Player | Join with a nickname; the server assigns an available color |
| GET | `/sessions/:code/players` | Public / Any caller | List seated players |
| POST | `/sessions/:code/roll` | Seated player | Roll the server-generated die and resolve movement |
| GET | `/sessions/:code/question` | Seated player | Read the current question and choices without correctness |
| POST | `/sessions/:code/answers` | Seated player | Submit only `question_id` and `choice_id` |
| POST | `/sessions/:code/punishments` | Active player | Deduct 1–6 tiles from another player |
| GET | `/sessions/:code/leaderboard?limit=10` | Public / Any caller | Read score and finish-order standings |

Games require 2–4 players. Starting with `RUNNING` sets `current_position` to 1 and starts the server-side question timer. `PATCH /sessions/:code` accepts only the next `current_position`; it returns `NOT_NEXT_QUESTION` for a skip and `NO_MORE_QUESTIONS` after the last question. Gameplay endpoints and question advancement require `RUNNING`; legacy `PLAYING` sessions must transition to `RUNNING` before play can continue. A server worker skips inactive turns after 10 seconds and resolves unanswered question events after 15 seconds, including after an API restart.

### Demo accounts

These accounts are loaded by `npm run db:reset`. Use the shared password
`QuizLadder-Demo-2026` to log in at `POST /api/v1/auth/login`.

| Role | School ID |
|---|---|
| ADMIN | `2099-0001` |
| HOST | `2099-0002` |
| HOST (second host) | `2099-0003` |
| PLAYER | `2023-00123` |

## What "completed" means in my game

A player is considered to have completed the game upon landing exactly on tile 100 of the Snakes and Ladders board, with any roll exceeding 100 causing the player to move backward from tile 100. The player's `finished_at` timestamp and finish position are recorded upon completion. The game session changes to `FINISHED` only after every player reaches tile 100; a host cannot close an unfinished game.

Correct answers to question events add time-weighted points: `round(1000 × (1 − elapsed_ms / (2 × 15000)))`. Wrong or late answers add zero points; the server measures elapsed time from `question_started_at`. Event movement is +2 tiles for a correct answer, −2 for a wrong answer, and −3 when no answer is submitted before the 15-second deadline. Every player may answer a given question once. The leaderboard uses finish order; Hub results report each player's accumulated answer score and rank equal scores together.

## Tables

1.users (library accounts, from Design Change Notice 01)
2.hosts
3.question_sets
4.questions
5.answers
6.boards
7.tiles
8.game_sessions
9.players (one seat per account per game: UNIQUE (session_id, user_id))
10.turns
11.player_answers (one answer per player per question)

## Database scripts

| Command | What it does |
|---|---|
| npm run db:migrate | Runs migrations that have not run yet |
| npm run db:migrate:status | Lists every migration as up or down |
| npm run db:seed | Loads the seed data |
| npm run db:check | Counts the rows in every table |
| npm run db:reset | Empties the database, rebuilds every table and reloads the seed data |
| npm run check | Runs the same automatic check that GitHub runs after every push |

