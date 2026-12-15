const MIN_MOVIE_YEAR = 1888;

/**
 * Validate a movie payload for Variant 2 (/api/movies).
 * Required fields: title (string), genre (string).
 * Optional fields: year (integer, 1888..currentYear), rating (number, 0..10).
 * Server-managed fields (id, createdAt, updatedAt) and unknown fields are ignored.
 *
 * @param {Record<string, unknown>} body
 * @param {{ partial?: boolean }} options
 * @returns {{ errors: string[], data: Record<string, unknown> }}
 */
export function validateMovie(body, { partial = false } = {}) {
  const errors = [];
  const data = {};
  const currentYear = new Date().getFullYear();

  // title (required string)
  if (!partial || 'title' in body) {
    if (body.title === undefined || body.title === null) {
      errors.push('title is required');
    } else if (typeof body.title !== 'string' || body.title.trim().length === 0) {
      errors.push('title must be a non-empty string');
    } else {
      data.title = body.title.trim();
    }
  }

  // genre (required string)
  if (!partial || 'genre' in body) {
    if (body.genre === undefined || body.genre === null) {
      errors.push('genre is required');
    } else if (typeof body.genre !== 'string' || body.genre.trim().length === 0) {
      errors.push('genre must be a non-empty string');
    } else {
      data.genre = body.genre.trim();
    }
  }

  // year (optional integer, 1888 to current year)
  if ('year' in body && body.year !== undefined) {
    if (!Number.isInteger(body.year) || body.year < MIN_MOVIE_YEAR || body.year > currentYear) {
      errors.push(`year must be an integer between ${MIN_MOVIE_YEAR} and ${currentYear}`);
    } else {
      data.year = body.year;
    }
  }

  // rating (optional number, 0 to 10)
  if ('rating' in body && body.rating !== undefined) {
    if (typeof body.rating !== 'number' || !Number.isFinite(body.rating) || body.rating < 0 || body.rating > 10) {
      errors.push('rating must be a number between 0 and 10');
    } else {
      data.rating = body.rating;
    }
  }

  return { errors, data };
}
