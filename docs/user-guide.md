# Quizladder API user guide

Base URL: <https://quizladder-api-ronnel-oraye.onrender.com/api/v1>. The
[interactive Swagger UI](https://quizladder-api-ronnel-oraye.onrender.com/api/v1/docs/)
lets you inspect and try each operation. See the [API reference](api-reference.md)
for every response status.

Protected requests use:

```http
Authorization: Bearer <token>
Content-Type: application/json
```

## Players

1. **Create an account.** Send `POST /auth/register` with `school_id` in
   `NNNN-NNNN` form, `full_name`, `email`, and a password of 8–72 characters
   containing a letter and a number. Registration creates a `PLAYER` account.
   **Errors:** `VALIDATION_FAILED`, `SCHOOL_ID_TAKEN`, `EMAIL_TAKEN`.
2. **Log in.** Send `POST /auth/login` with the school ID and password. Store
   the returned token securely and send it as a bearer token. Use
   `GET /auth/me` to confirm the authenticated account. **Errors:**
   `INVALID_CREDENTIALS`, `INVALID_TOKEN`.
3. **Join or rejoin.** Read a session with `GET /sessions/{code}`, then send
   `POST /sessions/{code}/players` with a nickname and your token. A player
   already seated in that session receives their existing seat on rejoin.
   New players can join only while the session is `WAITING`; each session
   seats at most four players. **Errors:** `SESSION_NOT_FOUND`,
   `SESSION_NOT_JOINABLE`, `SESSION_FULL`, `NICKNAME_TAKEN`.
4. **Take a turn.** When it is your turn in a `RUNNING` game, call
   `POST /sessions/{code}/roll`. The API returns the server-generated die
   result and any pending event. Read the current prompt with
   `GET /sessions/{code}/question`; submit `question_id` and `choice_id` to
   `POST /sessions/{code}/answers`, or resolve a pending punishment with
   `POST /sessions/{code}/punishments`. The server advances the turn. A turn
   with no action is skipped after 10 seconds; an unanswered question is
   resolved after 15 seconds. **Errors:** `GAME_NOT_RUNNING`, `FORBIDDEN`,
   `EVENT_PENDING`, `NOT_CURRENT_QUESTION`,
   `ALREADY_ANSWERED`, `NO_PUNISHMENT_PENDING`.
5. **Check progress.** Read `GET /sessions/{code}` and
   `GET /sessions/{code}/leaderboard?limit=10`. Landing exactly on tile 100
   completes a player; an over-roll bounces backward from tile 100. The
   session finishes only after every player has completed the board.
   **Errors:** `SESSION_NOT_FOUND`, `VALIDATION_FAILED`.

## Hosts

An administrator must first assign your account the `HOST` role.

1. **Prepare questions.** Use `POST /question-sets` to create a set, then
   `POST /question-sets/{id}/questions` to add questions and four choices per
   question. Use `GET`, `PATCH`, and `DELETE` on the question-set and question
   routes to manage content; `PUT /question-sets/{id}/cover` uploads a cover.
   Hosts can manage only their own sets. **Errors:** `AUTH_REQUIRED`,
   `FORBIDDEN`, `VALIDATION_FAILED`, `QUESTION_SET_NOT_FOUND`,
   `QUESTION_SET_NAME_TAKEN`, `QUESTION_SET_HAS_QUESTIONS`,
   `FILE_TOO_LARGE`, `INVALID_FILE_TYPE`.
2. **Create and open a game.** Send `POST /sessions` with an owned
   `question_set_id`. Share the returned six-digit `join_code`. At least two
   players and one question are required before changing its status to
   `RUNNING` with `PATCH /sessions/{code}`. **Errors:**
   `QUESTION_SET_NOT_FOUND`, `NOT_ENOUGH_PLAYERS`, `NO_QUESTIONS`,
   `INVALID_STATUS_CHANGE`.
3. **Monitor and finish.** Read `GET /sessions/{code}` and
   `GET /sessions/{code}/players` to follow the game. Gameplay runs on player
   requests; the API advances turns and resolves timeouts. A host cannot mark
   a game `FINISHED` until every player reaches tile 100.
   **Errors:** `SESSION_NOT_FOUND`, `GAME_NOT_COMPLETE`, `FORBIDDEN`.

## Admins

On Render, the first administrator is created at startup when
`ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` are set in the service environment.
The password must have at least 12 characters. In a seeded development
database, use the seeded administrator account. Log in through
`POST /auth/login`; list accounts with `GET /users`, and set a user's role
with `PATCH /users/{id}/role` using `PLAYER`, `HOST`, or `ADMIN`.
**Errors:** `AUTH_REQUIRED`, `FORBIDDEN`, `INVALID_CREDENTIALS`,
`VALIDATION_FAILED`, `USER_NOT_FOUND`.

## The Library Game Hub

The Hub reads the public game card from `GET /game-info` and finished results
from `GET /results`. Send the configured secret in `X-Hub-Key`; optionally
include `?since=<ISO-8601 timestamp>` to limit results to games finished since
that time. Each result includes the session code, start/end timestamps, player
school IDs, nicknames, scores and completion state, plus ranks and a podium.
**Errors:** `HUB_KEY_REQUIRED`, `INVALID_SINCE`.

## When something goes wrong

Errors have the shape `{ "error": { "code": "...", "message": "..." } }`.
Validation responses can include a `details` array with field messages.
Handle the stable `code`, not the human-readable message. Common cases:

| HTTP status | Code | What to do |
|---|---|---|
| 400 | `VALIDATION_FAILED`, `INVALID_JSON` | Correct the request body, path, or query parameter. |
| 401 | `AUTH_REQUIRED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS` | Log in again and send `Authorization: Bearer <token>`. |
| 401 | `HUB_KEY_REQUIRED` | Ask the Library Game Hub administrator to check `X-Hub-Key`. |
| 403 | `FORBIDDEN` | Use an account with the required role or ownership. |
| 404 | `SESSION_NOT_FOUND`, `QUESTION_SET_NOT_FOUND` | Check the join code or resource ID. |
| 409 | `SESSION_FULL`, `SESSION_NOT_JOINABLE`, `ALREADY_ANSWERED`, `NOT_NEXT_QUESTION` | Refresh the game state and follow its current rules. |
| 413 | `FILE_TOO_LARGE` | Upload a PNG or JPEG no larger than 1 MB. |
| 500 | `INTERNAL_ERROR` | Retry later; contact the API maintainer if it persists. |
