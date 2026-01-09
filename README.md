# CSV Sales Backend

High-performance CSV processing API with streaming aggregation and background processing.

## Requirements
- Node.js 18+
- Redis (for BullMQ)

## Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Create your env file:
   ```bash
   cp .env.example .env
   ```
3. Update `.env` with your values (at minimum `API_KEY`, `REDIS_URL`, `UPLOAD_DIR`, `RESULT_DIR`, `PUBLIC_BASE_URL`).
4. Start Redis (Docker example):
   ```bash
   docker run --name redis -p 6379:6379 redis:7
   ```

## Run
Start both processes (separate terminals):
- API server:
  ```bash
  npm run dev
  ```
- Worker:
  ```bash
  npm run worker:dev
  ```

## Quick Start (Smoke Test)
1. Upload a CSV:
   ```bash
   curl -X POST "http://localhost:5000/upload" ^
     -H "x-api-key: YOUR_API_KEY" ^
     -F "file=@C:/path/to/sales.csv"
   ```
2. Poll for status:
   ```bash
   curl -H "x-api-key: YOUR_API_KEY" "http://localhost:5000/jobs/<jobId>"
   ```
3. Download result:
   ```bash
   curl -H "x-api-key: YOUR_API_KEY" -o result.csv "http://localhost:5000/download/<resultId>"
   ```

## Test
```bash
npm test
```

Test suites:
- Unit + integration tests run without Redis.
- E2E tests require Redis; they will be skipped with a warning if Redis is not available.

## API
- `POST /upload` (multipart/form-data, field `file`, requires `x-api-key`) -> `{ jobId }`
- `GET /jobs/:id` (requires `x-api-key`) -> job state, progress, and result/error
- `GET /download/:resultId` (requires `x-api-key`) -> streamed CSV

Progress polling pattern: call `GET /jobs/:id` until state is `completed` and use `downloadUrl`.

## Algorithm & Efficiency
- Single-pass streaming over the CSV file using Node.js streams and `csv-parser`.
- Memory usage is O(D), where D is the number of unique departments (Map accumulation).
- Time complexity is O(N), where N is the number of rows.

## Security
- API key required via `x-api-key` header for downloads.
