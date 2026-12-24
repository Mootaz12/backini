import { escapeIdentifier, escapeLiteral } from 'pg';
import {
  CREATE_RESTORED,
  FULL_IMAGE_NEEDED,
  IS_READY,
  LOCALE_PROVIDERS,
  NOT_COMPARABLE,
  PLAIN_LOCALES,
  PREPARE,
  RESTORE_COMMANDS,
  SET_ENCODING,
  TEST_IMAGE_REPOSITORY,
  TEST_SERVER_ARGS,
} from '@connections/constants/postgres-test-server.constants';
import type {
  DatabaseLocale,
  ServerDetails,
} from '@connections/types/postgres-test-server.types';
import type { TestServer } from '@connections/types/test-server.types';

/** Sorts like the real one, where the image can. */
function toLocaleOptions(
  encoding: string,
  { datcollate, datctype, datlocprovider, ...names }: DatabaseLocale,
): string {
  const provider = LOCALE_PROVIDERS[datlocprovider ?? ''];
  const name = names.datlocale ?? names.daticulocale;
  // The images have no other locale for the other encodings.
  const isKnown =
    encoding === 'UTF8' ||
    [datcollate, datctype].every((locale) => PLAIN_LOCALES.includes(locale));
  return [
    isKnown && `LC_COLLATE ${escapeLiteral(datcollate)}`,
    isKnown && `LC_CTYPE ${escapeLiteral(datctype)}`,
    provider && name && `LOCALE_PROVIDER ${provider.name}`,
    provider && name && `${provider.option} ${escapeLiteral(name)}`,
  ]
    .filter(Boolean)
    .join(' ');
}

/** The official image of the same version, with the same roles. */
export function toTestServer({
  version,
  encoding,
  roles,
  locale,
}: ServerDetails): TestServer {
  // "17.12 (Debian 17.12-1.pgdg13+1)"
  const [exact] = version.split(' ');
  // Until 9.6, the major version had two numbers.
  const major = /^9\.\d+|^\d+/.exec(exact)?.[0];
  const fullImages = [exact, major].map(
    (tag) => `${TEST_IMAGE_REPOSITORY}:${tag}`,
  );
  return {
    images: fullImages.flatMap((image) => [`${image}-alpine`, image]),
    fullImages,
    fullImageNeeded: FULL_IMAGE_NEEDED,
    environment: {
      // Nobody can reach it: it has no network.
      POSTGRES_HOST_AUTH_METHOD: 'trust',
      POSTGRES_INITDB_ARGS: `--encoding=${encoding} --locale=C`,
    },
    args: TEST_SERVER_ARGS,
    isReady: IS_READY,
    prepare: {
      command: PREPARE,
      input: [
        SET_ENCODING,
        `${CREATE_RESTORED} ${toLocaleOptions(encoding, locale)};`,
        // Superusers, as some of them may own what only those can.
        ...roles.map(
          (role) => `CREATE ROLE ${escapeIdentifier(role)} SUPERUSER;`,
        ),
      ].join('\n'),
    },
    restore: RESTORE_COMMANDS,
    notComparable: NOT_COMPARABLE,
  };
}
