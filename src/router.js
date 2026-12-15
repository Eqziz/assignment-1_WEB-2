import {
  createMovie,
  deleteMovie,
  getInfo,
  getMovieById,
  listMovies,
  replaceMovie,
  updateMovie,
} from './handlers.js';
import { sendError } from './utils.js';

const MOVIE_ID_PATTERN = /^\/api\/movies\/([^/]+)$/;

/**
 * Route an incoming HTTP request by method and URL pathname.
 */
export async function routeRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname.length > 1 && url.pathname.endsWith('/')
    ? url.pathname.slice(0, -1)
    : url.pathname;
  const method = req.method.toUpperCase();

  // Route: /
  if (pathname === '/') {
    if (method !== 'GET') {
      sendError(res, 405, 'Method not allowed', null, { Allow: 'GET' });
      return;
    }
    await getInfo(req, res);
    return;
  }

  // Route: /api/movies
  if (pathname === '/api/movies') {
    if (method === 'GET') {
      await listMovies(req, res, { url });
      return;
    }
    if (method === 'POST') {
      await createMovie(req, res);
      return;
    }
    sendError(res, 405, 'Method not allowed', null, { Allow: 'GET, POST' });
    return;
  }

  // Route: /api/movies/:id
  const idMatch = pathname.match(MOVIE_ID_PATTERN);
  if (idMatch) {
    const id = decodeURIComponent(idMatch[1]);
    if (method === 'GET') {
      await getMovieById(req, res, { id });
      return;
    }
    if (method === 'PUT') {
      await replaceMovie(req, res, { id });
      return;
    }
    if (method === 'PATCH') {
      await updateMovie(req, res, { id });
      return;
    }
    if (method === 'DELETE') {
      await deleteMovie(req, res, { id });
      return;
    }
    sendError(res, 405, 'Method not allowed', null, {
      Allow: 'GET, PUT, PATCH, DELETE',
    });
    return;
  }

  // Unknown route
  sendError(res, 404, 'Route not found');
}
