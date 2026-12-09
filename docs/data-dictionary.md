# Data dictionary

Generated from the database by `npm run docs:dictionary` on 2026-12-09, then described by hand.

### `answers`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `answer_id` | bigint | no | auto number | ; PK | Identifier for one answer choice. |
| `question_id` | bigint | no |  | ; FK REFERENCES questions(question_id) ON UPDATE CASCADE ON DELETE RESTRICT; UNIQUE (answers_question_id_choice_index_unique) | Question this choice belongs to. |
| `choice_index` | integer | no |  | ; UNIQUE (answers_question_id_choice_index_unique); CHECK (answers_choice_index_check) | Display order of this choice within its question. |
| `answer_text` | text | no |  |  | Text displayed for this choice. |
| `is_correct` | boolean | no | `false` |  | Whether this is the correct choice; correctness is not exposed before answer submission. |

### `boards`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `board_id` | bigint | no | auto number | ; PK | Identifier for a game board. |
| `size` | integer | no | `100` | ; CHECK (boards_size_check) | Number of numbered tiles on the board; the implemented game uses 100. |

### `game_sessions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `session_id` | bigint | no | auto number | ; PK | Identifier for one game session. |
| `host_id` | bigint | no |  | ; FK REFERENCES hosts(host_id) ON UPDATE CASCADE ON DELETE RESTRICT | Host who owns and runs the session. |
| `question_set_id` | bigint | no |  | ; FK REFERENCES question_sets(question_set_id) ON UPDATE CASCADE ON DELETE RESTRICT | Question set used by this session. |
| `board_id` | bigint | no |  | ; UNIQUE (game_sessions_board_id_key); FK REFERENCES boards(board_id) ON UPDATE CASCADE ON DELETE RESTRICT | Board created for this session. |
| `join_code` | character(6) | no |  | ; UNIQUE (game_sessions_join_code_key) | Six-digit code players use to find the session. |
| `status` | character varying(20) | no | `'WAITING'` | ; CHECK (game_sessions_status_check) | Session lifecycle state: WAITING, PLAYING (legacy), RUNNING, or FINISHED. |
| `created_at` | timestamp without time zone | no | `CURRENT_TIMESTAMP` |  | Time the session was created. |
| `started_at` | timestamp without time zone | yes |  |  | Time the session entered active play. |
| `finished_at` | timestamp without time zone | yes |  |  | Time the session was completed. |
| `current_position` | integer | yes |  |  | Current question index in the session's question set. |
| `question_started_at` | timestamp with time zone | yes |  |  | Start time used to enforce the question-answer deadline. |
| `active_player_id` | bigint | yes |  | FK REFERENCES players(player_id) ON UPDATE CASCADE ON DELETE SET NULL | Player currently expected to act. |
| `turn_started_at` | timestamp with time zone | yes |  |  | Start time used to enforce the turn deadline. |

### `hosts`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `host_id` | bigint | no | auto number | ; PK | Identifier for a host profile. |
| `username` | character varying(50) | no |  | ; UNIQUE (hosts_username_key) | Unique host-profile username. |
| `password_hash` | character varying(255) | no |  |  | Stored host-profile password hash; never returned by API responses. |
| `created_at` | timestamp without time zone | no | `CURRENT_TIMESTAMP` |  | Time the host profile was created. |
| `user_id` | bigint | yes |  | FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE SET NULL; UNIQUE (hosts_user_id_key) | Linked account that receives the HOST role; nullable for legacy profiles. |

### `player_answers`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `player_answer_id` | bigint | no | auto number | ; PK | Identifier for one submitted answer. |
| `player_id` | bigint | no |  | ; FK REFERENCES players(player_id) ON UPDATE CASCADE ON DELETE RESTRICT; UNIQUE (player_answers_player_id_question_id_key) | Player who submitted the answer. |
| `question_id` | bigint | no |  | ; FK REFERENCES questions(question_id) ON UPDATE CASCADE ON DELETE RESTRICT; UNIQUE (player_answers_player_id_question_id_key) | Question answered; unique with player_id to prevent repeat answers. |
| `choice_id` | bigint | no |  | ; FK REFERENCES answers(answer_id) ON UPDATE CASCADE ON DELETE RESTRICT | Choice selected by the player. |
| `points` | integer | no |  |  | Points awarded for the answer after correctness and response time are checked. |
| `answered_at` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time the answer was recorded. |

### `players`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `player_id` | bigint | no | auto number | ; PK | Identifier for one player seat. |
| `session_id` | bigint | no |  | ; FK REFERENCES game_sessions(session_id) ON UPDATE CASCADE ON DELETE RESTRICT; UNIQUE (players_session_id_nickname_unique); UNIQUE (players_session_id_avatar_color_unique); UNIQUE (players_session_id_user_id_unique) | Session containing this seat; unique with nickname, avatar_color, and user_id. |
| `nickname` | character varying(30) | no |  | ; UNIQUE (players_session_id_nickname_unique) | Name displayed for this player in the session. |
| `avatar_color` | character varying(10) | no |  | ; UNIQUE (players_session_id_avatar_color_unique); CHECK (players_avatar_color_check) | Server-assigned color identifying this player's token. |
| `position` | integer | no | `1` | ; CHECK (players_position_check) | Player's current tile number. |
| `finish_position` | integer | yes |  | CHECK (players_finish_position_check) | Order in which this player finished the board. |
| `finished_at` | timestamp without time zone | yes |  |  | Time this player landed on tile 100. |
| `joined_at` | timestamp without time zone | no | `CURRENT_TIMESTAMP` |  | Time this player joined the session. |
| `user_id` | bigint | no |  | ; FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT; UNIQUE (players_session_id_user_id_unique) | Account occupying this seat; an account can occupy only one seat per session. |
| `score` | integer | no | `0` |  | Accumulated points from question answers. |

### `question_sets`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_set_id` | bigint | no | auto number | ; PK | Identifier for a host's question set. |
| `name` | character varying(100) | no |  | ; UNIQUE (question_sets_name_key) | Unique display name for the set. |
| `created_at` | timestamp without time zone | no | `CURRENT_TIMESTAMP` |  | Time the set was created. |
| `host_id` | bigint | no |  | FK REFERENCES hosts(host_id) ON UPDATE CASCADE ON DELETE CASCADE; ; FK REFERENCES hosts(host_id) ON UPDATE CASCADE ON DELETE CASCADE | Host who owns the set. |
| `cover_path` | character varying(255) | yes |  |  | Relative path to an uploaded PNG or JPEG cover, if present. |

### `questions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_id` | bigint | no | auto number | ; PK | Identifier for a question. |
| `question_set_id` | bigint | no |  | ; FK REFERENCES question_sets(question_set_id) ON UPDATE CASCADE ON DELETE RESTRICT | Set containing this question. |
| `question_text` | text | no |  |  | Prompt displayed to players. |

### `tiles`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `tile_id` | bigint | no | auto number | ; PK | Identifier for a board tile. |
| `board_id` | bigint | no |  | ; FK REFERENCES boards(board_id) ON UPDATE CASCADE ON DELETE RESTRICT; UNIQUE (tiles_board_id_tile_number_unique) | Board containing this tile. |
| `tile_number` | integer | no |  | ; UNIQUE (tiles_board_id_tile_number_unique); CHECK (tiles_tile_number_check) | Number of this tile on its board. |
| `tile_type` | character varying(20) | no |  | ; CHECK (tiles_tile_type_check) | Effect type for this tile, such as normal, snake, ladder, or event. |
| `destination_tile` | integer | yes |  | CHECK (tiles_destination_tile_check) | Destination tile for a snake or ladder; otherwise empty. |

### `turns`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `turn_id` | bigint | no | auto number | ; PK | Identifier for one turn record. |
| `session_id` | bigint | no |  | ; FK REFERENCES game_sessions(session_id) ON UPDATE CASCADE ON DELETE RESTRICT | Session in which this turn occurred. |
| `player_id` | bigint | no |  | ; FK REFERENCES players(player_id) ON UPDATE CASCADE ON DELETE RESTRICT | Player who took or timed out on this turn. |
| `turn_number` | integer | no |  |  | Sequential turn number within the session. |
| `dice_result` | integer | yes |  | CHECK (turns_dice_result_check) | Server-generated die value; empty when a turn is skipped. |
| `event_type` | character varying(20) | no | `'NONE'` | ; CHECK (turns_event_type_check) | Event produced by the landing tile, if any. |
| `event_target_player_id` | bigint | yes |  | FK REFERENCES players(player_id) ON UPDATE CASCADE ON DELETE RESTRICT | Target of a resolved punishment event, if any. |
| `event_amount` | integer | yes |  | CHECK (turns_event_amount_check) | Position change or punishment amount recorded for the event. |
| `question_id` | bigint | yes |  | FK REFERENCES questions(question_id) ON UPDATE CASCADE ON DELETE RESTRICT | Question associated with this turn's question event, if any. |
| `started_at` | timestamp without time zone | no |  |  | Time the turn began. |
| `ended_at` | timestamp without time zone | yes |  |  | Time the turn or event was resolved. |

### `users`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | bigint | no | auto number | ; PK | Identifier for an API account. |
| `school_id` | character varying(20) | no |  | ; UNIQUE (users_school_id_key) | Unique school identifier used to log in. |
| `full_name` | character varying(100) | no |  |  | Account holder's display name. |
| `email` | character varying(255) | no |  | ; UNIQUE (users_email_key) | Unique account email address. |
| `role` | character varying(20) | no | `'STUDENT'` | ; CHECK (users_role_check) | Authorization role, such as PLAYER, HOST, or ADMIN. |
| `created_at` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Time the account was created. |
| `password_hash` | character varying(60) | yes |  |  | Bcrypt password hash; never return it in API responses. |

