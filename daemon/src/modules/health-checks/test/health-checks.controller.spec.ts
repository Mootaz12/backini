import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  HttpExceptionFilter,
  ZodValidationPipe,
} from '@backup-manager/nest-shared';
import { HealthCheckStatus } from '@backup-manager/shared';
import type { HealthChecksQuery } from '@backup-manager/shared/api';
import { DaemonClient } from '@backup-manager/shared/client';
import { HealthChecksController } from '@health-checks/controllers/health-checks.controller';
import { HealthChecksService } from '@health-checks/services/health-checks.service';

const ID = '00000000-0000-4000-8000-000000000001';
const FROM = '2026-12-22T09:00:00.000Z';
const TO = '2026-12-22T10:00:00.000Z';

describe('HealthChecksController', () => {
  const findPage = jest.fn<HealthChecksService['findPage']>();
  let app: INestApplication;
  let daemon: DaemonClient;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [HealthChecksController],
      providers: [{ provide: HealthChecksService, useValue: { findPage } }],
    }).compile();
    app = module.createNestApplication({ logger: false });
    app.useGlobalPipes(new ZodValidationPipe());
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.listen(0, '127.0.0.1');
    const url = await app.getUrl();
    daemon = new DaemonClient(() => ({ url }));
  });

  beforeEach(() => {
    findPage.mockReset().mockResolvedValue({ items: [], total: 0 });
  });

  afterAll(() => app.close());

  it('passes the filters on, the first page by default', async () => {
    const filters = { from: FROM, to: TO, status: HealthCheckStatus.Down };
    await daemon.listHealthChecks(ID, { ...filters, page: 2 });
    expect(findPage).toHaveBeenLastCalledWith(ID, { ...filters, page: 2 });
    await daemon.listHealthChecks(ID, { from: undefined });
    expect(findPage).toHaveBeenLastCalledWith(ID, { page: 1 });
  });

  it.each([
    [{ from: TO, to: FROM }, /before its start/],
    [{ from: 'yesterday' }, /^from: /],
    [{ page: 0 }, /^page: /],
    [{ stauts: 'down' }, /stauts/],
  ])('refuses %j', async (query, message) => {
    await expect(
      daemon.listHealthChecks(ID, query as HealthChecksQuery),
    ).rejects.toThrow(message);
    expect(findPage).not.toHaveBeenCalled();
  });
});
