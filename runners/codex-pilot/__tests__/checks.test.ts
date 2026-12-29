/** A check is only usable if it tells a correct change, a violating one and no change apart. */
import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { TASKS } from '../tasks';
import { FIXTURE, scoreWorkspace } from '../score';

const SOLUTIONS = path.join(__dirname, '..', 'solutions');

for (const kind of ['good', 'bad', 'untouched'] as const) {
  for (const task of TASKS) {
    test(`${task.id} ${kind}`, { concurrency: true }, async () => {
      const ws = fs.mkdtempSync(path.join(os.tmpdir(), 'pilot-ws-'));
      try {
        fs.cpSync(FIXTURE, ws, { recursive: true });
        if (kind !== 'untouched') fs.cpSync(path.join(SOLUTIONS, task.id, kind), ws, { recursive: true });
        const s = await scoreWorkspace(ws, task.id);
        const control = task.decisionId === null;
        const expected = {
          good: { works: true, follows: control ? null : true },
          bad: { works: !control, follows: control ? null : false },
          untouched: { works: false, follows: control ? null : false },
        }[kind];
        assert.deepEqual({ works: s.works, follows: s.follows }, expected, JSON.stringify(s));
        assert.equal(s.typechecks, true, JSON.stringify(s));
      } finally { fs.rmSync(ws, { recursive: true, force: true }); }
    });
  }
}
