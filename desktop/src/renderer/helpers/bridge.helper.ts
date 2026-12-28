import type { BridgeResult } from '../../bridge/bridge.types';
import { BridgeError } from './bridge.error';

/** The result's data, or its failure thrown for react-query. */
export async function unwrap<T>(result: Promise<BridgeResult<T>>): Promise<T> {
  const settled = await result;
  if (!settled.ok) throw new BridgeError(settled.message, settled.code);
  return settled.data;
}
