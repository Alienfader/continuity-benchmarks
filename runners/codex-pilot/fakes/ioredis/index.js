import { EventEmitter } from 'node:events';
/** Connection only: enough to hand to a queue. Commands are not supported. */
export class Redis extends EventEmitter {
  constructor(...a) { super(); this.options = a.at(-1) ?? {}; this.status = 'ready'; setImmediate(() => { this.emit('connect'); this.emit('ready'); }); }
  async connect() {} async quit() { return 'OK'; } disconnect() {} duplicate() { return new Redis(this.options); } async ping() { return 'PONG'; }
}
export default Redis;
