export const POSTGRES_REPOSITORY = 'https://apt.postgresql.org/pub/repos/apt';

/** The oldest in the repository; it also reads older servers. */
export const OLDEST_PG_DUMP = 10;

/** How many newer versions can stand in for a missing one. */
export const NEWER_MAJORS_TRIED = 10;

export const CLIENT_PACKAGE = 'postgresql-client-';
export const LIBRARY_PACKAGE = 'libpq5';

/** Where Debian and Ubuntu put each version, side by side. */
export const PG_DUMP_FILES = 'usr/lib/postgresql/*/bin/pg_dump';
export const LIBRARY_FILES = 'usr/lib/*/libpq.so.5';

/** In the folder of all engines' tools. */
export const TOOLS_FOLDER = 'postgres';

/** Then a newer minor version may fix its bugs. */
export const TOOL_MAX_AGE_DAYS = 30;

export const PARTIAL_DOWNLOAD = '.partial';

/** What the system says when a program can't start without one. */
export const MISSING_LIBRARY = /loading shared libraries: ([^:\s]+)/;
