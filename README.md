<h1>
  <img src="desktop/assets/icon.svg" alt="" width="48" align="center" />
  backup-manager
</h1>

Backs up PostgreSQL and SQLite databases. Backups start on demand or on a schedule.

| Part        | Folder     | Role                                                |
| ----------- | ---------- | --------------------------------------------------- |
| Daemon      | `daemon/`  | NestJS API, the only one that opens the SQLite file |
| CLI         | `cli/`     | Command line client of the daemon                   |
| Desktop app | `desktop/` | Electron client of the daemon                       |
| Shared      | `shared/`  | Schemas, error codes, HTTP client, NestJS helpers   |

> [!WARNING]
> **Do not install the daemon on a production server.** It is made for your own computer.
>
> - **It uses a lot there.** Each backup is restored to test it, which takes memory, disk and CPU. The daemon also keeps the passwords of the databases, and the backups.
> - **Its API has no login.** Any program or user on the same machine can use it: read the list of databases, back them up, or remove their backups.
>
> To back up a production database, run the daemon on another computer and connect it to that database.

## Install

On Ubuntu 24.04 or newer, or a system based on it such as Linux Mint 22 (64-bit Intel or AMD), download the `.deb` of the [last release](https://github.com/Mootaz12/backini/releases/latest), then:

```bash
sudo apt install ./backini_*_amd64.deb
```

It installs the desktop app, the `backini` command, and the daemon, which starts by itself when you log in. To update, install the newer `.deb` the same way.

Up to 0.2.0 the package was named `backup-manager`, like another tool of Ubuntu that `apt upgrade` installs in its place. If you had it, remove it in the same command, once; your data is kept:

```bash
sudo apt install ./backini_*_amd64.deb backup-manager-
```

- Your databases, passwords and backups are in `~/.local/share/backup-manager`. Removing the package keeps them.
- To change a setting of `daemon/.env.example`, put it in a `.env` file in that folder, then run `systemctl --user restart backini`. Leave `PORT` as it is: the app and the command look for the daemon on 4310.
- PostgreSQL backups are tested with [Podman](https://podman.io), installed with the package. It needs no root and no group, only the ranges in `/etc/subuid` and `/etc/subgid` that Ubuntu gives to each account.
- Up to 0.2.1 the tests used Docker. Its images stay: `docker image ls postgres` lists them, `docker image rm <image>` removes one.
- One user per computer: if two are logged in, the second one's app shows the databases of the first.
- To keep the daemon from starting: `systemctl --user mask --now backini`. Updates respect it.
- The daemon stops when you log out. To keep it running: `sudo loginctl enable-linger $USER`.
- Its log: `journalctl --user -u backini`.

## Run from the code

Needs Node 26 (`nvm use`) and pnpm 12. On Debian and Ubuntu the daemon downloads the `pg_dump` it needs; elsewhere, install one as recent as your PostgreSQL servers.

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
pnpm cli databases add --name Shop --tag local --host localhost --database shop --user postgres --password
pnpm cli databases add --name Notes --tag local --engine sqlite --database /home/me/notes.db
pnpm cli databases test --host localhost --database shop --user postgres --password
pnpm cli databases test <id>
pnpm cli databases list
pnpm cli databases health        # is each database up?
pnpm cli databases health <id> --from "2026-12-22 14:00" --to "2026-12-22 18:00" --status down
pnpm cli databases update <id> --port 5433 --tag prod
pnpm cli databases backup <id>       # back up now
pnpm cli databases backups <id>      # list its backups
pnpm cli databases failures          # of all databases; --since 2026-12-22
pnpm cli databases remove <id>       # --remove-backups to remove its files too
```

Testing a connection shows the server's version. A database is saved only once the daemon could log in to it, and new connection settings only once they work.

## Backups

A backup is one file, readable only by you, in the folder chosen for its database (`--backup-folder` in the CLI). Without one, it goes to `backups` in the folder of the daemon (`daemon/`, or `~/.local/share/backup-manager` once installed), or the folder in `BACKUPS_DIR`:

`backup_<tag>_<host>@<database>_<year>-<month>-<day>_<hour>:<minute>.<sql|bak>`

The tag and the format are settings of the database:

| Format         | File             | Restore into an empty PostgreSQL database | Restore SQLite         |
| -------------- | ---------------- | ----------------------------------------- | ---------------------- |
| SQL            | `.sql`           | `psql -d <database> -f <file>`            | `sqlite3 new.db <file` |
| Compressed     | `.bak`           | `pg_restore -d <database> <file>`         | `gunzip <file >new.db` |
| Both (default) | a backup of each |                                           |                        |

- On a disk that refuses `:` in names, like most USB keys, it is replaced by `-`. Such a disk may not keep the files private.
- The last 30 backups of each database are kept, per format. One that failed, or does not restore, never replaces a good one.
- Both makes two backups, one after the other. Each is listed, and succeeds or fails, on its own.
- A chosen folder must exist. It is never created, so a backup fails when the folder is gone, as with an unplugged disk. After a change, earlier backups stay where they are, and still count among the 30.
- A file appears only once it is complete.
- A backup is stopped when the server sends nothing for 10 minutes, or when the daemon stops.
- A database can't be removed while it is being backed up.
- Removing a database asks whether to keep its files; the CLI keeps them unless told otherwise.

### SQLite

A SQLite database is a file on the daemon's computer: give its full path instead of a host, user and password. The daemon must be able to read it.

- Nothing has to be installed: the daemon uses the SQLite built into Node.
- The file can be in use. The backup holds what was committed when it started; it waits up to 30 seconds for a locked file.
- A `.bak` is the database file itself, compressed. A `.sql` is a script like the one of `sqlite3 .dump`.
- The daemon works on a copy in the system's temporary folder (`TMPDIR`), which needs room for up to three times the database.
- Its restore test needs no Podman: it restores into a throwaway file, then runs SQLite's `integrity_check`.
- In the names of its backups, `<host>` is `localhost` and `<database>` is the name of the file.

### Restore test

For SQLite, see above. For PostgreSQL, after each backup, the daemon restores the file in a throwaway Podman container, to prove that it can be. It uses the official image of the server's exact version, such as `postgres:17.12-alpine`, with the same encoding, locale and roles. The container runs without root, has no network and is removed afterwards.

| Result         | Meaning                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------ |
| Restored       | The whole file was restored without an error                                                                       |
| Restore failed | It was not; the file is kept, and it is reported like a failed backup                                              |
| Not tested     | The test could not be done, with the reason: no Podman, or an extension, locale or tablespace that the image lacks |

- It needs Podman, and room for a restored copy of the database. Without Podman, backups are made but not tested.
- The Alpine image is used, as it is smaller. It lacks collations such as `en_US`, so a backup that fails because of how text sorts is restored again in the full image (`postgres:17.12`).
- Images are downloaded once (50 to 320 MB each, up to 470 MB for a full one) and stay. The app's Images page, or `pnpm cli images`, lists those of PostgreSQL on this computer and says which are safe to remove: only those the daemon downloaded, that no container and no database's tests use. `podman image rm <image>` removes one.
- One test runs at a time, for 6 hours at most. The database can't be backed up again until its test ends, which may wait for those of other databases. Scheduled backups due meanwhile are skipped.
- It is on by default. Turn it off in the database's settings, or with `databases update <id> --no-test-restore`.
- It checks that the file restores, not that its data equals the server's.

### What happened to the backups

The app's "All backups" page lists those of every database with their restore tests, and can show only what succeeded, failed or is running. In the CLI:

```bash
pnpm cli databases backups                   # of all databases; add an id for one
pnpm cli databases backups --status failed   # or succeeded, or running
pnpm cli databases failures                  # only the reasons
```

The app also shows a notification when a backup starts, when it is made and its restore test begins, and when it ends: restored, or failed with the reason. This holds for scheduled backups and those you start.

- A step already over when the app looks is skipped: a small SQLite file may only show the end.
- It needs the app open. What ended while it was closed is reported when it opens again.

To store backups elsewhere, implement `BackupStorage` next to `LocalStorage` in `daemon/src/modules/storage`.

### pg_dump

Before each backup the daemon asks the server its version, and uses the `pg_dump` of that version:

1. one installed on the computer, or
2. one it downloads from [PostgreSQL's own repository](https://wiki.postgresql.org/wiki/Apt) into `daemon/tools`, or the folder in `TOOLS_DIR`. `apt` checks its signature; nothing is installed and no admin rights are needed. After 30 days it downloads it again in the background, for the fixes.
3. If it can't be downloaded, the closest newer one there is. Such a backup may show errors when restored on the older server.

Servers older than PostgreSQL 10 are read with `pg_dump` 10. Testing a connection, in the app or with the CLI, also gets the tool ready.

`pnpm test:e2e` proves it with Docker: a daemon without `pg_dump` backs up PostgreSQL 9.6 to 19, and each backup is restored and compared. The daemon also tests its own restores of 9.6 and 17. It backs up a SQLite file too, which the `sqlite3` command restores.

## Schedules

A database can have one schedule, which backs it up automatically: every day at a time, except some days, or a cron expression with 5 parts. Set it on the app's Backups page, or with the CLI:

```bash
pnpm cli databases schedule                                   # all of them, with their next run
pnpm cli databases schedule <id> --at 03:00 --except sat,sun
pnpm cli databases schedule <id> --cron "0 3 1 * *"
pnpm cli databases schedule <id> --pause                      # --resume, --remove
```

- Times are those of the computer the daemon runs on, and backups start within 10 seconds.
- Runs missed while the daemon was off are made up for by one backup when it starts. Those missed while paused are not.
- A run is skipped while another backup of the database is running.

## Tags

Each database has one tag, a name and a color. `local`, `dev` and `prod` are there from the start; add, rename, recolor or remove them on the app's Tags page, or with the CLI:

```bash
pnpm cli tags list
pnpm cli tags add --name staging --color "#e0a030"
pnpm cli tags update staging --name preprod
pnpm cli tags remove preprod
```

Backups made before a tag is renamed keep their name. A tag that a database uses can't be removed.

## Health checks

Every 30 seconds, and when it starts, the daemon logs in to each database and saves the result in the `health_checks` table: up with the time taken, or down with the reason. The CLI and the desktop app show the last one, and all those of a database, filtered by date and status. Checks are kept for 30 days; removing a database removes its checks.

## Live updates

`GET /api/events` streams what changes (server-sent events): `databases`, `tags`, `schedules`, `backups` or `health-checks`. The desktop app reads that part again when it is told to, so it never polls.

## Add an engine

Add it to `DatabaseEngine` and `DATABASE_ENGINES` in `shared/common/src/databases`. The API, CLI and desktop app then offer it, with its default port. Then add its connector, which tests a connection, gets its backup tool ready, dumps a database and describes a container to test its restores in, next to `PostgresConnector` in `daemon/src/modules/connections`.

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

Stored passwords are encrypted (AES-256-GCM) and never returned by the API. The key is `secret.key` in the folder of the daemon (`daemon/`, or `~/.local/share/backup-manager` once installed), or the path in `SECRET_KEY_PATH`; the daemon creates it, readable only by you.

- Without the key, stored passwords can't be recovered. Back it up, apart from the SQLite file.
- With a lost or replaced key, the health check says the password can't be read: restore the key or enter the password again.
- Anyone who has both files can read the passwords.

## Releases

Each pull request merged to `main` makes a release once the checks pass: a new tag, and a GitHub release with the `.deb`. Pull requests merged close together can share one. A label on the pull request chooses the version, and the highest one wins:

| Label        | Example         |
| ------------ | --------------- |
| none         | 0.1.0 → 0.1.1   |
| `minor`      | 0.1.1 → 0.2.0   |
| `major`      | 0.2.0 → 1.0.0   |
| `no release` | nothing is made |

The version is only in the tag: `package.json` does not change. `pnpm package` makes the `.deb` in `packaging/dist`; stop `pnpm daemon` first, as it replaces `daemon/dist`.
