# backup-manager

Backs up databases on a schedule (PostgreSQL for now). For now it only registers the databases.

| Part | Folder | Role |
|---|---|---|
| Daemon | `daemon/` | NestJS API, the only one that opens the SQLite file |
| CLI | `cli/` | Command line client of the daemon |
| Desktop app | `desktop/` | Electron client of the daemon |
| Shared | `shared/` | Schemas, error codes, HTTP client, NestJS helpers |

## Run

Needs Node 26 (`nvm use`) and pnpm 12.

```bash
pnpm install
cp daemon/.env.example daemon/.env
pnpm --filter @backup-manager/daemon migration:run

pnpm daemon                 # API on http://127.0.0.1:4310/api, Swagger at /api/docs
pnpm desktop                # in another terminal
pnpm cli databases --help
```

`DAEMON_URL` points the CLI and desktop app at another address (default `http://127.0.0.1:4310/api`).

So that web pages can't use it, the daemon answers only when addressed as `127.0.0.1`, `localhost` or `[::1]`, and refuses requests from another origin (403).

```bash
pnpm cli databases add --name Shop --host localhost --database shop --user postgres --password
pnpm cli databases test --host localhost --database shop --user postgres --password
pnpm cli databases test <id>
pnpm cli databases list
pnpm cli databases health        # is each database up?
pnpm cli databases health <id> --from "2026-12-22 14:00" --to "2026-12-22 18:00" --status down
pnpm cli databases update <id> --port 5433
pnpm cli databases remove <id>
```

Testing a connection shows the server's version. A database is saved only once the daemon could log in to it, and new connection settings only once they work.

## Health checks

Every 30 seconds, and when it starts, the daemon logs in to each database and saves the result in the `health_checks` table: up with the time taken, or down with the reason. The CLI and the desktop app show the last one, and all those of a database, filtered by date and status. Checks are kept for 30 days; removing a database removes its checks.

## Live updates

`GET /api/events` streams what changes (server-sent events): `databases` or `health-checks`. The desktop app reads that part again when it is told to, so it never polls.

## Add an engine

Add it to `DatabaseEngine` and `DATABASE_ENGINES` in `shared/common/src/databases`. The API, CLI and desktop app then offer it, with its default port. Then add its connector next to `PostgresConnector` in `daemon/src/modules/connections`.

## Test

```bash
pnpm test
```

Jest runs the daemon, CLI and shared tests in Node, and the desktop screens in jsdom with a fake daemon.

The tests that connect to a real PostgreSQL are skipped unless `TEST_POSTGRES_URL` is set; GitHub Actions always runs them:

```bash
docker run -d --rm --name test-postgres -e POSTGRES_PASSWORD=secret -e POSTGRES_DB=shop -p 55432:5432 postgres:17
TEST_POSTGRES_URL=postgres://postgres:secret@localhost:55432/shop pnpm test
```

GitHub Actions type-checks, tests and builds the three apps on every pull request and on `main` (`.github/workflows/ci.yml`).

## Passwords

Stored passwords are encrypted (AES-256-GCM) and never returned by the API. The key is `daemon/secret.key`, or the path in `SECRET_KEY_PATH`; the daemon creates it, readable only by you.

- Without the key, stored passwords can't be recovered. Back it up, apart from the SQLite file.
- With a lost or replaced key, the health check says the password can't be read: restore the key or enter the password again.
- Anyone who has both files can read the passwords.
