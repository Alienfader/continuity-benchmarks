const pilot = (globalThis.__pilot ??= { calls: [] });
const span = () => ({ setTag() { return this; }, addTags() { return this; }, finish() {}, context: () => ({}) });
const rec = (name) => pilot.calls.push({ lib: 'dd-trace', op: 'span', args: [name] });
const tracer = { init: () => tracer, use: () => tracer, startSpan: (n) => (rec(n), span()), trace: (n, o, f) => { rec(n); return (f ?? o)(span(), () => {}); }, wrap: (n, f) => f, scope: () => ({ active: () => null, activate: (_s, f) => f() }) };
export const init = tracer.init; export { tracer }; export default tracer;
