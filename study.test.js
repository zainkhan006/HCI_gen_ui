import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { test } from 'node:test';
import { moods, trackLength } from './public/catalog.js';
import { createStudyServer } from './server.js';

test('serves playable tracks and records only valid, distinct submissions', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'roomtone-test-'));
  const csv = join(directory, 'responses.csv');
  const server = createStudyServer(csv);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    server.close();
    await once(server, 'close');
    await rm(directory, { recursive: true, force: true });
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (body) => fetch(`${base}/api/responses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const landing = await fetch(base);
  assert.equal(landing.status, 200);
  assert.match(await landing.text(), /How are you/);
  await assert.rejects(readFile(csv), { code: 'ENOENT' });

  for (const mood of Object.values(moods)) {
    for (const track of mood.tracks) {
      const result = await fetch(`${base}/audio/${track.id}.wav`, { headers: { Range: 'bytes=0-4095' } });
      assert.equal(result.status, 206);
      const audio = Buffer.from(await result.arrayBuffer());
      assert.equal(audio.toString('ascii', 0, 4), 'RIFF');
      assert.equal(audio.toString('ascii', 8, 12), 'WAVE');
      assert.equal(audio.readUInt32LE(40), Math.round(trackLength(track) * audio.readUInt32LE(24)) * 2);
      assert.ok(audio.subarray(44).some((byte) => byte !== 0));
    }
  }

  const responses = Object.keys(moods).map((mood, index) => ({
    session_id: String(index + 1).repeat(32), mood, mood_fit: 5, navigation_ease: 4, feeling_after: 3,
    comment: index === 0 ? '=test, "quoted"\nnext line' : '',
  }));
  for (const bad of [{ mood_fit: 0 }, { mood: ['happy'] }, { session_id: `${responses[0].session_id}\n` }, { comment: 'x'.repeat(501) }]) {
    assert.equal((await post({ ...responses[0], ...bad })).status, 400);
  }
  await assert.rejects(readFile(csv), { code: 'ENOENT' });

  const submissions = await Promise.all([...responses, responses[0]].map(post));
  assert.ok(submissions.every(({ status }) => status === 204));
  const rows = (await readFile(csv, 'utf8')).trimEnd().split('\n');
  assert.equal(rows.length, 4);
  assert.equal(rows[0], 'submitted_at_utc,session_id,mood,mood_fit,navigation_ease,feeling_after,comment');
  for (const { mood, session_id } of responses) {
    assert.equal(rows.filter((row) => row.includes(`,${session_id},${mood},5,4,3,`)).length, 1);
  }
  assert.ok(rows.some((row) => row.endsWith(`,"'=test, ""quoted"" next line"`)));
  assert.equal((await fetch(`${base}/data/responses.csv`)).status, 404);
  assert.equal((await fetch(`${base}/api/responses`)).status, 404);
});
