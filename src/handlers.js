import { randomUUID } from 'node:crypto';
import { readAll, writeAll } from './storage.js';
import { parseBody, sendError, sendJson, sendNoContent } from './utils.js';
import { validateMovie } from './validate.js';

/**
 * GET / - Return student and API metadata.
 */
export async function getInfo(_req, res) {
  sendJson(res, 200, {
    data: {
      fullName: 'Nodir Mukhammedov',
      group: 'SE-2536',
      variant: 2,
      resource: 'Movies',
      endpoints: [
        'GET /',
        'GET /api/movies',
        'GET /api/movies?genre=<value>',
        'GET /api/movies/:id',
        'POST /api/movies',
        'PUT /api/movies/:id',
        'PATCH /api/movies/:id',
        'DELETE /api/movies/:id',
      ],
    },
  });
}

/**
 * GET /api/movies - List all movies or filter by ?genre=<value> (case-insensitive exact match).
 */
export async function listMovies(_req, res, { url }) {
  const movies = await readAll();
  const hasGenreFilter = url.searchParams.has('genre');

  const result = hasGenreFilter
    ? movies.filter(
        (movie) =>
          typeof movie.genre === 'string' &&
          movie.genre.toLowerCase() === url.searchParams.get('genre').toLowerCase()
      )
    : movies;

  sendJson(res, 200, {
    count: result.length,
    data: result,
  });
}

/**
 * GET /api/movies/:id - Get a single movie by ID.
 */
export async function getMovieById(_req, res, { id }) {
  const movies = await readAll();
  const movie = movies.find((item) => item.id === id);

  if (!movie) {
    sendError(res, 404, 'Movie not found');
    return;
  }

  sendJson(res, 200, { data: movie });
}

/**
 * POST /api/movies - Create a new movie record.
 */
export async function createMovie(req, res) {
  const body = await parseBody(req);
  const { errors, data } = validateMovie(body, { partial: false });

  if (errors.length > 0) {
    sendError(res, 400, 'Validation failed', errors);
    return;
  }

  const now = new Date().toISOString();
  const newMovie = {
    id: randomUUID(),
    ...data,
    createdAt: now,
    updatedAt: now,
  };

  const movies = await readAll();
  movies.push(newMovie);
  await writeAll(movies);

  sendJson(
    res,
    201,
    { data: newMovie },
    { Location: `/api/movies/${newMovie.id}` }
  );
}

/**
 * PUT /api/movies/:id - Replace an existing movie record.
 * Checks existence (404) before validating the request body (400).
 */
export async function replaceMovie(req, res, { id }) {
  const movies = await readAll();
  const index = movies.findIndex((item) => item.id === id);

  if (index === -1) {
    sendError(res, 404, 'Movie not found');
    return;
  }

  const body = await parseBody(req);
  const { errors, data } = validateMovie(body, { partial: false });

  if (errors.length > 0) {
    sendError(res, 400, 'Validation failed', errors);
    return;
  }

  const existing = movies[index];
  const updatedMovie = {
    id: existing.id,
    ...data,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };

  movies[index] = updatedMovie;
  await writeAll(movies);

  sendJson(res, 200, { data: updatedMovie });
}

/**
 * PATCH /api/movies/:id - Partially update an existing movie record.
 * Checks existence (404) before validating the request body (400).
 */
export async function updateMovie(req, res, { id }) {
  const movies = await readAll();
  const index = movies.findIndex((item) => item.id === id);

  if (index === -1) {
    sendError(res, 404, 'Movie not found');
    return;
  }

  const body = await parseBody(req);
  const { errors, data } = validateMovie(body, { partial: true });

  if (errors.length > 0) {
    sendError(res, 400, 'Validation failed', errors);
    return;
  }

  const existing = movies[index];
  const updatedMovie = {
    ...existing,
    ...data,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };

  movies[index] = updatedMovie;
  await writeAll(movies);

  sendJson(res, 200, { data: updatedMovie });
}

/**
 * DELETE /api/movies/:id - Delete a movie record.
 */
export async function deleteMovie(_req, res, { id }) {
  const movies = await readAll();
  const index = movies.findIndex((item) => item.id === id);

  if (index === -1) {
    sendError(res, 404, 'Movie not found');
    return;
  }

  movies.splice(index, 1);
  await writeAll(movies);

  sendNoContent(res);
}
