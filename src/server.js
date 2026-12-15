import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { routeRequest } from './router.js';
import { HttpError, sendError } from './utils.js';

/**
 * Create and configure the HTTP server with request logging and top-level error handling.
 */
export function createAppServer() {
  return createServer(async (req, res) => {
    const startTime = Date.now();
    const requestTime = new Date().toISOString();

    res.on('finish', () => {
      const durationMs = Date.now() - startTime;
      console.log(`[${requestTime}] ${req.method} ${req.url} ${res.statusCode} - ${durationMs}ms`);
    });

    try {
      await routeRequest(req, res);
    } catch (err) {
      if (err instanceof HttpError) {
        if (!res.headersSent) {
          sendError(res, err.status, err.message, err.details);
        }
        return;
      }

      console.error('Unexpected server error:', err);
      if (!res.headersSent) {
        sendError(res, 500, 'Internal server error');
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const port = Number(process.env.PORT) || 3000;
  const server = createAppServer();
  server.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}
