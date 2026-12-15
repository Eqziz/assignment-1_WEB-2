const MAX_BODY_BYTES = 1024 * 1024; // 1 MB

/**
 * Custom error class for expected HTTP client errors (e.g., 400).
 */
export class HttpError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

/**
 * Send a JSON response with consistent Content-Type header.
 */
export function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  res.end(body);
}

/**
 * Send a standardized JSON error response.
 */
export function sendError(res, statusCode, message, details = null, extraHeaders = {}) {
  const errorBody = {
    status: statusCode,
    message,
  };
  if (Array.isArray(details) && details.length > 0) {
    errorBody.details = details;
  }
  sendJson(res, statusCode, { error: errorBody }, extraHeaders);
}

/**
 * Send a 204 No Content response with an empty body.
 */
export function sendNoContent(res) {
  res.writeHead(204);
  res.end();
}

/**
 * Read the request stream and parse it as a JSON object.
 * Throws HttpError(400) for empty bodies, invalid JSON, or non-object JSON values.
 */
export function parseBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let settled = false;

    req.on('data', (chunk) => {
      if (settled) return;
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        settled = true;
        reject(new HttpError(400, 'Request body is too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      const raw = Buffer.concat(chunks).toString('utf-8').trim();
      if (!raw) {
        reject(new HttpError(400, 'Request body must be a JSON object'));
        return;
      }

      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        reject(new HttpError(400, 'Invalid JSON in request body'));
        return;
      }

      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        reject(new HttpError(400, 'Request body must be a JSON object'));
        return;
      }

      resolve(parsed);
    });

    req.on('error', () => {
      if (settled) return;
      settled = true;
      reject(new HttpError(400, 'Failed to read request body'));
    });
  });
}
