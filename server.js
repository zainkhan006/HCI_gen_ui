import { createServer } from 'node:http';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { moods, surveyQuestions } from './public/catalog.js';
import { renderTrack } from './synth.js';

const staticFiles = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/catalog.js', ['catalog.js', 'text/javascript; charset=utf-8']],
]);
const tracks = new Map(Object.values(moods).flatMap(({ tracks }) => tracks.map((track) => [`/audio/${track.id}.wav`, track])));
const audioCache = new Map();
const ratingFields = surveyQuestions.map(({ id }) => id);
const columns = ['submitted_at_utc', 'session_id', 'mood', ...ratingFields, 'comment'];

function sendText(response, status, text) {
  response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(text);
}

function validResponse(body) {
  return body && typeof body === 'object' &&
    typeof body.session_id === 'string' && body.session_id.length === 32 && /^[a-f0-9]{32}$/.test(body.session_id) &&
    typeof body.mood === 'string' && Object.hasOwn(moods, body.mood) &&
    ratingFields.every((key) => Number.isInteger(body[key]) && body[key] >= 1 && body[key] <= 5) &&
    typeof body.comment === 'string' && body.comment.length <= 500;
}

function csvComment(comment) {
  const singleLine = comment.replace(/[\x00-\x1f\x7f]+/g, ' ').trim();
  const safe = /^[=+\-@＝＋－＠]/u.test(singleLine) ? `'${singleLine}` : singleLine;
  return `"${safe.replaceAll('"', '""')}"`;
}

function createResponseWriter(csvPath) {
  let pending = Promise.resolve();
  let savedIds;
  let writeHeader;

  return (body) => {
    const next = pending.then(async () => {
      if (!savedIds) {
        await mkdir(dirname(csvPath), { recursive: true });
        const existing = await readFile(csvPath, 'utf8').catch((error) => {
          if (error.code !== 'ENOENT') throw error;
          return '';
        });
        savedIds = new Set(existing.split('\n').slice(1).map((line) => line.split(',', 2)[1]));
        writeHeader = existing.length === 0;
      }
      if (savedIds.has(body.session_id)) return;
      const row = [new Date().toISOString(), body.session_id, body.mood, ...ratingFields.map((key) => body[key]), csvComment(body.comment)];
      const header = writeHeader ? `${columns.join(',')}\n` : '';
      await appendFile(csvPath, `${header}${row.join(',')}\n`, { mode: 0o600 });
      savedIds.add(body.session_id);
      writeHeader = false;
    });
    pending = next.catch(() => {});
    return next;
  };
}

async function receiveResponse(request, response, writeResponse) {
  if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
    request.resume();
    return sendText(response, 415, 'Send the response as JSON.');
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > 8192) {
      request.resume();
      return sendText(response, 413, 'Response is too large.');
    }
    chunks.push(chunk);
  }
  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return sendText(response, 400, 'Invalid survey response.');
  }
  if (!validResponse(body)) return sendText(response, 400, 'Invalid survey response.');
  await writeResponse(body);
  response.writeHead(204, { 'Cache-Control': 'no-store' }).end();
}

function sendAudio(request, response, path, track) {
  if (!audioCache.has(path)) audioCache.set(path, renderTrack(track));
  const audio = audioCache.get(path);
  const headers = {
    'Content-Type': 'audio/wav',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=3600',
  };
  if (!request.headers.range) {
    response.writeHead(200, { ...headers, 'Content-Length': audio.length });
    return response.end(request.method === 'HEAD' ? undefined : audio);
  }
  const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range);
  if (match && (match[1] || match[2])) {
    const start = match[1] ? Number(match[1]) : Math.max(0, audio.length - Number(match[2]));
    const end = match[1] && match[2] ? Math.min(audio.length - 1, Number(match[2])) : audio.length - 1;
    if (start <= end) {
      response.writeHead(206, { ...headers, 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${audio.length}` });
      return response.end(request.method === 'HEAD' ? undefined : audio.subarray(start, end + 1));
    }
  }
  response.writeHead(416, { ...headers, 'Content-Range': `bytes */${audio.length}` }).end();
}

export function createStudyServer(csvPath) {
  const writeResponse = createResponseWriter(csvPath);
  return createServer(async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      const path = new URL(request.url, 'http://localhost').pathname;
      if (request.method === 'POST' && path === '/api/responses') {
        await receiveResponse(request, response, writeResponse);
        return;
      }
      if (request.method === 'GET' || request.method === 'HEAD') {
        const track = tracks.get(path);
        if (track) return sendAudio(request, response, path, track);
        const asset = staticFiles.get(path);
        if (asset) {
          const [name, contentType] = asset;
          const bytes = await readFile(new URL(`./public/${name}`, import.meta.url));
          response.writeHead(200, { 'Content-Type': contentType, 'Content-Length': bytes.length });
          return response.end(request.method === 'HEAD' ? undefined : bytes);
        }
      }
      sendText(response, 404, 'Page not found.');
    } catch (error) {
      console.error('Request failed.', error.code ?? error.name);
      if (response.headersSent) response.destroy();
      else sendText(response, 500, 'The request couldn’t be completed.');
    }
  });
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const csvPath = resolve(process.env.RESPONSES_CSV || fileURLToPath(new URL('./data/responses.csv', import.meta.url)));
  const host = process.env.HOST || '127.0.0.1';
  const port = Number(process.env.PORT || 3000);
  const server = createStudyServer(csvPath);
  server.listen(port, host, () => {
    console.log(`Roomtone is listening on http://${host}:${server.address().port}`);
  });
}
