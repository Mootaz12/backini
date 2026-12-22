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

```bash
pnpm cli databases add --name Shop --host localhost --database shop --user postgres --password
pnpm cli databases test --host localhost --database shop --user postgres --password
pnpm cli databases test <id>
pnpm cli databases list
pnpm cli databases update <id> --port 5433
pnpm cli databases remove <id>
```

Testing a connection shows the server's version. A database is saved only once the daemon could log in to it, and new connection settings only once they work.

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
- Anyone who has both files can read the passwords.
