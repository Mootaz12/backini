<h1>
  <img src="desktop/assets/icon.svg" alt="" width="48" align="center" />
  backini
</h1>

Backs up your databases, on demand or on a schedule, and tests that each backup restores. It has a daemon that does the work, a desktop app and a CLI.

Supported today: PostgreSQL, MySQL, MariaDB and SQLite. It is built so that other databases can be added.

> [!WARNING]
> **Do not install the daemon on a production server.** Its restore tests take a lot of memory, disk and CPU, and it keeps the passwords and the backups of the databases. Run it on another computer, and connect it to the production database.

## Install

On Ubuntu 24.04 or newer, or a system based on it (64-bit Intel or AMD), download the `.deb` of the [last release](https://github.com/Mootaz12/backini/releases/latest), then:

```bash
sudo apt install ./backini_*_amd64.deb
```

The daemon starts by itself when you log in. To update, press **Update** in the app when it shows a newer version, or run `backini update`.

- Backups of database servers are tested with [Podman](https://podman.io), installed with the package. It needs no root. MySQL and MariaDB are also backed up with it.
- Everything is in `~/.local/share/backini`, and stays there if you remove the package.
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

- The first client is an admin: it can add and remove the others, in **Clients** or with `backini clients`. If you lose it, `backini token "New" --admin` makes another.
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

| Database   | `.sql`                         | `.bak`                               |
| ---------- | ------------------------------ | ------------------------------------ |
| PostgreSQL | `psql -d <database> -f <file>` | `pg_restore -d <database> <file>`    |
| MySQL      | `mysql <database> <file`       | `gunzip <file \| mysql <database>`   |
| MariaDB    | `mariadb <database> <file`     | `gunzip <file \| mariadb <database>` |
| SQLite     | `sqlite3 new.db <file`         | `gunzip <file >new.db`               |

The user of a MySQL or MariaDB backup needs the rights to read everything, triggers, events and routines included. Without them the backup fails, rather than leave parts out.

Tables without transactions, such as MyISAM, are not backed up at one exact moment: what is written to them meanwhile may be in the backup or not.

## Why it works this way

**Keys, like SSH.** The daemon holds the passwords of your databases, so an address alone must not be enough to use it.

- The daemon and each client make their own key, and the private part never leaves their computer. There is no shared password to leak.
- The token is only for the first meeting: it tells the client which daemon to trust, and the daemon which client to accept. Once used, or after 10 minutes, it is useless.
- Removing one client doesn't affect the others.
- It needs no domain name and no certificate to buy or renew, so it works the same on one computer or across a network.

**Podman, not Docker.** For a database server, a restore test runs a real one of the same version, or the closest there is, in a container that is removed afterwards.

- The backup tools of MySQL and MariaDB run the same way, from the image of the server's own version. So they always match it, and nothing else has to be installed.
- Using Docker usually means access to its socket, which is as powerful as root on the computer.
- Podman runs the containers as your own user, with no root and no service in the background. So a problem in the daemon or in a backup doesn't hand over root.

## Develop

Needs Node 26 and pnpm 12.

```bash
pnpm install
cp daemon/.env.example daemon/.env
pnpm --filter @backini/daemon migration:run

pnpm daemon      # API on https://127.0.0.1:4310/api, its docs at /api/docs
pnpm desktop     # in another terminal
pnpm cli --help  # `pnpm cli token` needs the daemon started once
pnpm test        # with TEST_POSTGRES_URL set, also against a real PostgreSQL
pnpm test:e2e    # real backups and restores: needs Docker Compose
```

Each pull request merged to `main` publishes a release. Its label chooses the version: `minor`, `major`, `no release`, or none for a patch.
