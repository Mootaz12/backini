import type { BridgeResult } from '../../bridge/bridge.types';

/** The result's data, or its failure thrown for react-query. */
export async function unwrap<T>(result: Promise<BridgeResult<T>>): Promise<T> {
  const settled = await result;
  if (!settled.ok) throw new Error(settled.message);
  return settled.data;
}
