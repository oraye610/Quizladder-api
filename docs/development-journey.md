# Development journey: [your game title] API

Student: [your name] · Section: [3-1 or 3-2] · Group: [group name]

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens
- Date worked: Dec 7, 2026
- Built password-hashed registration and login, JWT account lookup, and admin-only user listing and role changes.
- Added seeded demo accounts, removed demo-header authentication from requests, and verified all 48 Postman requests after a fresh database reset.

## M2 · The question bank
- Date worked: Dec 7, 2026
- Added searchable, paginated question-set listings, nested question and choice management, and owner-only edits that freeze once a set is used in a game session.
- Added validated PNG/JPEG cover uploads and expanded the Postman collection to 65 tested requests.

## M3 · Gameplay
- Date worked: Dec 7, 2026
- Added server-timed gameplay questions and one-answer-per-player enforcement, transactional score increments, server-side dice rolls, event resolution, punishment movement, bounce-back, and finish-order leaderboards.
- Changed player joining to nickname-only requests with server-assigned available colors, replacing the former client-supplied `avatar_color` field. Extended `PATCH /sessions/:code` with sequential question advancement and prevented closing before all players finish.
- Added gameplay migrations and whole-game Postman coverage; verified the exported collection completes a game and appears in Hub results.
- Added PostgreSQL-backed timeout processing for unanswered question events and inactive turns, and made gameplay actions and question advancement require `RUNNING`.

## M4 · Automated tests and server preparation

## M5 · API documentation and deployment

## M6 · The SE1 portfolio and the release

## M7 · The Test Report
