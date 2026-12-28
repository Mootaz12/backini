<h1>
  <img src="desktop/assets/icon.svg" alt="" width="48" align="center" />
  backini
</h1>

Backs up PostgreSQL and SQLite databases, on demand or on a schedule, and tests that each backup restores. It has a daemon that does the work, a desktop app and a CLI.

> [!WARNING]
> **Do not install the daemon on a production server.** Its restore tests take a lot of memory, disk and CPU, and it keeps the passwords and the backups of the databases. Run it on another computer, and connect it to the production database.

## Install

On Ubuntu 24.04 or newer, or a system based on it (64-bit Intel or AMD), download the `.deb` of the [last release](https://github.com/Mootaz12/backini/releases/latest), then:

```bash
sudo apt install ./backini_*_amd64.deb
```

The daemon starts by itself when you log in. To update, press **Update** in the app when it shows a newer version, or run `backini update`.

Up to 0.2.0 the package was named `backup-manager`, like another tool of Ubuntu that `apt upgrade` installs in its place. If you had it, remove it in the same command, once; your data is kept:

```bash
sudo apt install ./backini_*_amd64.deb backup-manager-
```

- PostgreSQL backups are tested with [Podman](https://podman.io), installed with the package. It needs no root.
- Up to 0.2.1 the tests used Docker. Its images stay: `docker image ls postgres` lists them, `docker image rm <image>` removes one.
- Everything is in `~/.local/share/backup-manager`, and stays there if you remove the package.
- Keep a copy of that folder. Without its `secret.key`, the saved passwords can't be read; without its `identity.json`, every client needs a new token.
- Settings go in a `.env` file in that folder; see [`daemon/.env.example`](daemon/.env.example). Then run `systemctl --user restart backini`.
- The daemon stops when you log out. To keep it running: `sudo loginctl enable-linger $USER`.
- Its log: `journalctl --user -u backini`.

## Connect

The daemon answers only the apps and CLIs that joined it. On its computer, make a token:

```bash
backini token "My laptop"
```

Paste it in the app, or in `backini connect`. It works once, for 10 minutes: the app or the CLI is then known by its own key, and never needs another. Each one needs its own token.

- The first client is an admin: it can add and remove the others, in **Settings** or with `backini clients`. If you lose it, `backini token "New" --admin` makes another.
- To connect from another computer, put `LISTEN_ADDRESS=0.0.0.0` in the `.env` of the daemon and restart it. Then give its address with the token.
- Everything is encrypted, and both sides check each other's key.

## Use the CLI

```bash
backini databases add --name Shop --tag prod --host localhost --database shop --user postgres --password
backini databases add --name Notes --tag local --engine sqlite --database /home/me/notes.db
backini databases schedule <id> --at 03:00 --except sat,sun
backini databases backup <id>
backini databases backups --status failed
```

`backini --help` lists the rest.

## Restore a backup

The last 30 backups of each database are kept, per format. Restore into an empty database:

| File   | PostgreSQL                        | SQLite                 |
| ------ | --------------------------------- | ---------------------- |
| `.sql` | `psql -d <database> -f <file>`    | `sqlite3 new.db <file` |
| `.bak` | `pg_restore -d <database> <file>` | `gunzip <file >new.db` |

## Develop

Needs Node 26 and pnpm 12.

```bash
pnpm install
cp daemon/.env.example daemon/.env
pnpm --filter @backup-manager/daemon migration:run

pnpm daemon      # API on https://127.0.0.1:4310/api, its docs at /api/docs
pnpm desktop     # in another terminal
pnpm cli --help  # `pnpm cli token` needs the daemon started once
pnpm test        # with TEST_POSTGRES_URL set, also against a real PostgreSQL
pnpm test:e2e    # real backups and restores: needs Docker Compose
```

Each pull request merged to `main` publishes a release. Its label chooses the version: `minor`, `major`, `no release`, or none for a patch.
