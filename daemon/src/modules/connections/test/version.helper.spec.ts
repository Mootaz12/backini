import { describe, expect, it } from '@jest/globals';
import { toImages } from '@connections/helpers/version.helper';

describe('toImages', () => {
  it.each([
    ['MySQL 8.4.7', ['db:8.4.7', 'db:8.4']],
    ['8.0.46-0ubuntu0.24.04.6', ['db:8.0.46', 'db:8.0']],
    ['MariaDB 11.8.2-MariaDB-ubu2404', ['db:11.8.2', 'db:11.8']],
    ['9.0', ['db:9.0']],
    ['--privileged', []],
  ])('finds the images of %s', (version, images) => {
    expect(toImages('db', version)).toEqual(images);
  });
});
