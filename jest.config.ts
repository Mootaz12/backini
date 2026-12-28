import type { Config } from 'jest';
import { pathsToModuleNameMapper } from 'ts-jest';
import ts from 'typescript';

const { config: tsconfig } = ts.readConfigFile(
  './tsconfig.base.json',
  ts.sys.readFile,
) as { config: { compilerOptions: { paths: Record<string, string[]> } } };

const shared = {
  rootDir: '.',
  testRegex: '.*\\.spec\\.tsx?$',
  moduleFileExtensions: ['js', 'json', 'ts', 'tsx'],
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      { tsconfig: '<rootDir>/tsconfig.jest.json' },
    ] as [string, Record<string, unknown>],
  },
  moduleNameMapper: {
    ...pathsToModuleNameMapper(tsconfig.compilerOptions.paths, {
      prefix: '<rootDir>/',
    }),
    '^@/(.*)$': '<rootDir>/desktop/src/renderer/$1',
    '\\.css$': '<rootDir>/desktop/test/style.stub.ts',
    '\\.svg\\?no-inline$': '<rootDir>/desktop/test/asset.stub.ts',
  },
  globals: { __VERSION__: 'dev' },
};

const config: Config = {
  projects: [
    {
      ...shared,
      displayName: 'node',
      roots: ['daemon/src', 'cli/src', 'shared', 'desktop/src/main'].map(
        (path) => `<rootDir>/${path}`,
      ),
      testEnvironment: 'node',
    },
    {
      ...shared,
      displayName: 'desktop-ui',
      roots: ['<rootDir>/desktop/src/renderer'],
      testEnvironment: 'jsdom',
    },
  ],
};

export default config;
