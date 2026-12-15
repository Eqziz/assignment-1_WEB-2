import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_DATA_FILE = path.resolve(__dirname, '..', 'data', 'movies.json');

/**
 * Resolve the active JSON data file path.
 * Uses process.env.DATA_FILE when provided (useful for isolated tests).
 */
export function getDataFilePath() {
  return process.env.DATA_FILE ? path.resolve(process.env.DATA_FILE) : DEFAULT_DATA_FILE;
}

/**
 * Read all movie records from the JSON file.
 * Creates the file with an empty array [] if it does not exist.
 */
export async function readAll() {
  const filePath = getDataFilePath();
  try {
    const content = await readFile(filePath, 'utf-8');
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === 'ENOENT') {
      await writeAll([]);
      return [];
    }
    throw err;
  }
}

/**
 * Write all movie records to the JSON file.
 */
export async function writeAll(records) {
  const filePath = getDataFilePath();
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(records, null, 2) + '\n', 'utf-8');
}
