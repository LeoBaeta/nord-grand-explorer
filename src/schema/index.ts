import { NORD_GRAND_PARAMS } from './params';
import { ParamRegistry } from './registry';

export const registry = new ParamRegistry();
let initialized = false;

export function initSchema(): ParamRegistry {
  if (!initialized) {
    registry.registerAll(NORD_GRAND_PARAMS);
    initialized = true;
  }
  return registry;
}

export * from './types';
export * from './formatters';
export * from './params';
export * from './registry';
export * from './catalogs/pianos';
export * from './catalogs/samples';
export * from './catalogs/programs';
