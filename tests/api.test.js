import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createAppServer } from '../src/server.js';

let tempDir;
let dataFile;
let server;
let baseUrl;

async function startServer() {
  server = createAppServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
}

async function stopServer() {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
    server = null;
  }
}

test.before(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), 'movies-api-test-'));
  dataFile = path.join(tempDir, 'movies.json');
  process.env.DATA_FILE = dataFile;
  await startServer();
});

test.after(async () => {
  await stopServer();
  delete process.env.DATA_FILE;
  if (tempDir) {
    await rm(tempDir, { recursive: true, force: true });
  }
});

test('GET / returns student and API info', async () => {
  const res = await fetch(`${baseUrl}/`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/json; charset=utf-8');

  const body = await res.json();
  assert.equal(body.data.fullName, 'Nodir Mukhammedov');
  assert.equal(body.data.group, 'SE-2536');
  assert.equal(body.data.variant, 2);
  assert.equal(body.data.resource, 'Movies');
  assert.ok(Array.isArray(body.data.endpoints));
  assert.ok(body.data.endpoints.length >= 7);
});

test('GET /api/movies creates missing data file with [] and returns empty list', async () => {
  const res = await fetch(`${baseUrl}/api/movies`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/json; charset=utf-8');

  const body = await res.json();
  assert.deepEqual(body, { count: 0, data: [] });

  const diskContent = await readFile(dataFile, 'utf-8');
  assert.deepEqual(JSON.parse(diskContent), []);
});

test('POST /api/movies rejects invalid JSON and non-object JSON with 400', async () => {
  const invalidJsonRes = await fetch(`${baseUrl}/api/movies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{ bad json',
  });
  assert.equal(invalidJsonRes.status, 400);
  const invalidJsonBody = await invalidJsonRes.json();
  assert.equal(invalidJsonBody.error.status, 400);

  const arrayBodyRes = await fetch(`${baseUrl}/api/movies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '["not", "an", "object"]',
  });
  assert.equal(arrayBodyRes.status, 400);
  const arrayBody = await arrayBodyRes.json();
  assert.equal(arrayBody.error.status, 400);
});

test('POST /api/movies returns all validation errors at once', async () => {
  const res = await fetch(`${baseUrl}/api/movies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      year: 1800,
      rating: 12,
    }),
  });

  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.error.status, 400);
  assert.equal(body.error.message, 'Validation failed');
  assert.equal(body.error.details.length, 4);
});

test('Full CRUD lifecycle, server-managed fields, filtering, and persistence across restart', async () => {
  // Create movie 1 (sending spoofed server fields & unknown field)
  const createRes1 = await fetch(`${baseUrl}/api/movies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: 'fake-id',
      createdAt: '2000-01-01T00:00:00.000Z',
      updatedAt: '2000-01-01T00:00:00.000Z',
      extraField: 'should be ignored',
      title: 'Inception',
      genre: 'Sci-Fi',
      year: 2010,
      rating: 8.8,
    }),
  });
  assert.equal(createRes1.status, 201);
  assert.equal(createRes1.headers.get('content-type'), 'application/json; charset=utf-8');

  const created1 = (await createRes1.json()).data;
  assert.notEqual(created1.id, 'fake-id');
  assert.notEqual(created1.createdAt, '2000-01-01T00:00:00.000Z');
  assert.equal(created1.extraField, undefined);
  assert.equal(createRes1.headers.get('location'), `/api/movies/${created1.id}`);

  // Create movie 2
  const createRes2 = await fetch(`${baseUrl}/api/movies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Parasite',
      genre: 'Thriller',
      year: 2019,
      rating: 8.5,
    }),
  });
  assert.equal(createRes2.status, 201);
  const created2 = (await createRes2.json()).data;

  // Filter by genre (case-insensitive exact match)
  const filterRes = await fetch(`${baseUrl}/api/movies?genre=sci-fi`);
  assert.equal(filterRes.status, 200);
  const filterBody = await filterRes.json();
  assert.equal(filterBody.count, 1);
  assert.equal(filterBody.data[0].id, created1.id);

  // Get by ID
  const getOneRes = await fetch(`${baseUrl}/api/movies/${created1.id}`);
  assert.equal(getOneRes.status, 200);
  assert.equal((await getOneRes.json()).data.title, 'Inception');

  // PUT checks 404 before 400
  const putMissingRes = await fetch(`${baseUrl}/api/movies/non-existent-id`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: 'invalid json',
  });
  assert.equal(putMissingRes.status, 404);

  // PUT replaces record
  const putRes = await fetch(`${baseUrl}/api/movies/${created1.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Inception (IMAX)',
      genre: 'Sci-Fi',
    }),
  });
  assert.equal(putRes.status, 200);
  const replaced = (await putRes.json()).data;
  assert.equal(replaced.id, created1.id);
  assert.equal(replaced.createdAt, created1.createdAt);
  assert.equal(replaced.title, 'Inception (IMAX)');
  assert.equal(replaced.year, undefined);

  // PATCH checks 404 before 400
  const patchMissingRes = await fetch(`${baseUrl}/api/movies/non-existent-id`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: 'invalid json',
  });
  assert.equal(patchMissingRes.status, 404);

  // PATCH updates only sent fields
  const patchRes = await fetch(`${baseUrl}/api/movies/${created1.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rating: 9.2 }),
  });
  assert.equal(patchRes.status, 200);
  const patched = (await patchRes.json()).data;
  assert.equal(patched.title, 'Inception (IMAX)');
  assert.equal(patched.rating, 9.2);

  // Restart server and verify persistence
  await stopServer();
  await startServer();

  const afterRestartRes = await fetch(`${baseUrl}/api/movies/${created1.id}`);
  assert.equal(afterRestartRes.status, 200);
  assert.equal((await afterRestartRes.json()).data.rating, 9.2);

  // DELETE returns 204 with empty body
  const deleteRes = await fetch(`${baseUrl}/api/movies/${created2.id}`, {
    method: 'DELETE',
  });
  assert.equal(deleteRes.status, 204);
  assert.equal(await deleteRes.text(), '');

  // Subsequent GET returns 404
  const getDeletedRes = await fetch(`${baseUrl}/api/movies/${created2.id}`);
  assert.equal(getDeletedRes.status, 404);
});

test('Unknown routes return 404 and unsupported methods return 405 with Allow header', async () => {
  const notFoundRes = await fetch(`${baseUrl}/api/unknown`);
  assert.equal(notFoundRes.status, 404);

  const methodNotAllowedRoot = await fetch(`${baseUrl}/`, { method: 'POST' });
  assert.equal(methodNotAllowedRoot.status, 405);
  assert.equal(methodNotAllowedRoot.headers.get('allow'), 'GET');

  const methodNotAllowedList = await fetch(`${baseUrl}/api/movies`, { method: 'DELETE' });
  assert.equal(methodNotAllowedList.status, 405);
  assert.equal(methodNotAllowedList.headers.get('allow'), 'GET, POST');

  const methodNotAllowedItem = await fetch(`${baseUrl}/api/movies/123`, { method: 'POST' });
  assert.equal(methodNotAllowedItem.status, 405);
  assert.equal(methodNotAllowedItem.headers.get('allow'), 'GET, PUT, PATCH, DELETE');
});
