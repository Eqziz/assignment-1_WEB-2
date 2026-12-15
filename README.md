# Assignment 1 — Server-Side Programming Fundamentals with Node.js

- **Full Name:** Nodir Mukhammedov
- **Group:** SE-2536
- **Student ID:** 253172 (Last digit: `2`)
- **Variant:** 2 — **Movies** (`/api/movies`)

---

## Installation & Running

Requires **Node.js LTS v22 or newer** (uses built-in modules only; `dependencies` is empty).

```bash
# Install (no external dependencies required)
npm install

# Start the server (default port 3000, or set PORT env variable)
npm start

# Start in watch mode during development
npm run dev

# Run automated tests
npm test
```

---

## API Endpoints

| Method | Path | Description | Success |
| --- | --- | --- | --- |
| `GET` | `/` | Returns student & API info | `200` |
| `GET` | `/api/movies` | List all movies (optional `?genre=<value>`) | `200` |
| `GET` | `/api/movies/:id` | Get a single movie by ID | `200` |
| `POST` | `/api/movies` | Create a new movie | `201` + `Location` |
| `PUT` | `/api/movies/:id` | Replace an existing movie | `200` |
| `PATCH` | `/api/movies/:id` | Partially update a movie | `200` |
| `DELETE` | `/api/movies/:id` | Delete a movie | `204` |

### `curl` Examples

**1. `GET /` (API Info)**
```bash
curl http://localhost:3000/
```

**2. `GET /api/movies` (List all / filter by `genre`)**
```bash
curl http://localhost:3000/api/movies
curl "http://localhost:3000/api/movies?genre=sci-fi"
```

**3. `GET /api/movies/:id` (Get one movie)**
```bash
curl http://localhost:3000/api/movies/a1b2c3d4-1111-4000-8000-000000000001
```

**4. `POST /api/movies` (Create a movie)**
```bash
curl -X POST http://localhost:3000/api/movies \
  -H "Content-Type: application/json" \
  -d '{"title":"Dune: Part Two","genre":"Sci-Fi","year":2024,"rating":8.6}'
```

**5. `PUT /api/movies/:id` (Replace a movie)**
```bash
curl -X PUT http://localhost:3000/api/movies/a1b2c3d4-1111-4000-8000-000000000001 \
  -H "Content-Type: application/json" \
  -d '{"title":"Inception","genre":"Sci-Fi","year":2010,"rating":9.0}'
```

**6. `PATCH /api/movies/:id` (Partial update)**
```bash
curl -X PATCH http://localhost:3000/api/movies/a1b2c3d4-1111-4000-8000-000000000001 \
  -H "Content-Type: application/json" \
  -d '{"rating":9.1}'
```

**7. `DELETE /api/movies/:id` (Delete a movie)**
```bash
curl -X DELETE http://localhost:3000/api/movies/a1b2c3d4-1111-4000-8000-000000000001
```

---

## AI Usage Statement

An AI assistant was used solely to help answer clarifying questions during the work.
