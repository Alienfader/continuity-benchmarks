const pilot = (globalThis.__pilot ??= { calls: [] });
const client = { async waitForInitialization() { return client; }, initialized: () => true, on() {}, once() {}, async close() {}, async flush() {},
  async variation(k) { pilot.calls.push({ lib: 'launchdarkly', op: 'flag', args: [k] }); return Boolean(pilot.flagsOn); }, boolVariation(k) { return client.variation(k); } };
export const init = () => client; export default { init };
