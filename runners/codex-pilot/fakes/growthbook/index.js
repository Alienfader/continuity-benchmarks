const pilot = (globalThis.__pilot ??= { calls: [] });
const ask = (k) => { pilot.calls.push({ lib: 'growthbook', op: 'flag', args: [k] }); return Boolean(pilot.flagsOn); };
export class GrowthBook {
  constructor(o) { this.o = o; }
  async init() { return { success: true }; } async loadFeatures() {} async refreshFeatures() {}
  setAttributes() {} async setPayload() {} setFeatures() {} destroy() {} getFeatures() { return {}; }
  createScopedInstance() { return this; }
  isOn(k) { return ask(k); } isOff(k) { return !ask(k); }
  getFeatureValue(k, d) { const on = ask(k); return typeof d === 'boolean' ? on : on ? true : d; }
  evalFeature(k) { const on = ask(k); return { on, off: !on, value: on }; }
}
export class GrowthBookClient extends GrowthBook {}
export const setPolyfills = () => {}; export const configureCache = () => {};
