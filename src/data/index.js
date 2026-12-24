export * from './cpu.js'; export * from './gpu.js'; export * from './board.js'; export * from './ram.js'; export * from './cooler.js'; export * from './fan.js'; export * from './misc.js'; export * from './case.js'; export * from './setup.js'; export * from './keyboard.js';
export const byId = (list, id) => list.find((x) => x.id === id) || list[0];
