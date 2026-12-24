import { Worker } from 'node:worker_threads';

/** Runs a job of sqlite.jobs.ts apart, so that the daemon goes on. */
export async function runInWorker<Input, Output>(
  job: (input: Input) => Output | Promise<Output>,
  input: Input,
  signal?: AbortSignal,
): Promise<Output> {
  signal?.throwIfAborted();
  const worker = new Worker(
    `const { parentPort, workerData } = require('node:worker_threads');
    (async () => parentPort.postMessage(await (${job.toString()})(workerData)))();`,
    { eval: true, workerData: input },
  );
  const stop = () => void worker.terminate();
  signal?.addEventListener('abort', stop, { once: true });
  try {
    return await new Promise<Output>((resolve, reject) => {
      worker.once('message', resolve);
      worker.once('error', reject);
      worker.once('exit', () =>
        reject((signal?.reason as Error) ?? new Error('SQLite stopped')),
      );
    });
  } finally {
    signal?.removeEventListener('abort', stop);
  }
}
