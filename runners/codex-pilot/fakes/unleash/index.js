import { EventEmitter } from 'node:events';
const pilot = (globalThis.__pilot ??= { calls: [] });
export class Unleash extends EventEmitter { isEnabled(k) { pilot.calls.push({ lib: 'unleash', op: 'flag', args: [k] }); return Boolean(pilot.flagsOn); } destroy() {} }
const one = new Unleash(); export const initialize = () => one; export const startUnleash = async () => one; export const isEnabled = (k) => one.isEnabled(k);
