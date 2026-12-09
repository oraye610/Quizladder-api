# SE2 handoff: Quizladder frontend

## Connection

| Item | Value |
|---|---|
| Production base URL | `https://quizladder-api-ronnel-oraye.onrender.com/api/v1` |
| Interactive API docs | <https://quizladder-api-ronnel-oraye.onrender.com/api/v1/docs/> |
| Local base URL | `http://localhost:3001/api/v1` |
| Contract | Hub Contract v1.2; OpenAPI source: `src/docs/openapi.yaml` |
| CORS | Set `CORS_ORIGINS` to the exact frontend origin (scheme, host, and optional port; no path). Multiple origins are comma-separated. Ask the API owner to add a deployed frontend origin. |
| Login | `POST /auth/login` returns a JWT. Send it as `Authorization: Bearer <token>` on protected requests. Keep it out of URLs and logs. On `401 INVALID_TOKEN`, clear it and ask the user to log in again. |
| First request | Render's free web service can sleep after 15 minutes without traffic; allow about a minute for the first request after it wakes. `GET /health` checks service/database health. |

Use the [API reference](api-reference.md) for request and response schemas and
the [user guide](user-guide.md) for the role workflows and error codes.

## Screens and the endpoints they use

| Screen or flow | Endpoints |
|---|---|
| Sign up and sign in | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Host question-set list and editor | `GET /question-sets`, `POST /question-sets`, `GET /question-sets/{id}`, `PATCH /question-sets/{id}`, `DELETE /question-sets/{id}` |
| Question and cover editor | `GET/POST /question-sets/{id}/questions`, `PATCH/DELETE /question-sets/{id}/questions/{questionId}`, `PUT /question-sets/{id}/cover` |
| Host game setup | `POST /sessions`, `PATCH /sessions/{code}`, `GET /sessions/{code}` |
| Player lobby | `GET /sessions/{code}`, `GET /sessions/{code}/players`, `POST /sessions/{code}/players` |
| Game board and turn | `GET /sessions/{code}`, `POST /sessions/{code}/roll`, `GET /sessions/{code}/question`, `POST /sessions/{code}/answers`, `POST /sessions/{code}/punishments` |
| Scores and standings | `GET /sessions/{code}/leaderboard?limit=10` |
| Account administration | `GET /users`, `PATCH /users/{id}/role` |

Use the shared `error.code` to drive UI states. In particular, handle
`SESSION_NOT_JOINABLE` and `SESSION_FULL` in the lobby; `FORBIDDEN` for role,
ownership, and turn access; `EVENT_PENDING`, `NOT_CURRENT_QUESTION`, and
`ALREADY_ANSWERED` during play; and `INVALID_TOKEN` by returning to sign-in.

## Known limits

- A session supports two to four players and four server-assigned avatar colors.
- A player finishes only by landing on tile 100. The session finishes after all
  seated players finish.
- Turns time out after 10 seconds; an unanswered question resolves after 15
  seconds. The client should show the server's state rather than run its own
  authoritative timer or scoring rules.
- The API does not provide WebSockets or server-sent events. Refresh session
  and player state with a modest polling interval and backoff.
- The free Render web service sleeps when idle. Cover files live on its
  ephemeral filesystem and can disappear on restart or spin-down. The free
  Postgres database expires after 30 days, has no backups, and is for
  evaluation only. See [Render's free-plan details](https://render.com/docs/free).
- The server accepts one allow-listed browser origin per entry in
  `CORS_ORIGINS`; coordinate new preview or production origins with the API
  owner.

## SE2 backlog, priority order

1. **P0 — Build the browser client.** Implement the sign-in, host content,
   lobby, gameplay, and leaderboard screens against the endpoints above.
2. **P1 — Use durable production infrastructure before real use.** Move to a
   paid database plan with backups and adopt durable object storage for cover
   images; configure and verify the frontend CORS origin.
3. **P2 — Add a live-update transport if polling is not sufficient.** Define
   authenticated push events and reconnect behavior before adding WebSockets
   or server-sent events.
4. **P3 — Add frontend deployment and end-to-end checks.** Exercise role
   journeys, timeout behavior, and error states against a non-production API
   and database.
