# CSV Sales Backend

High-performance CSV processing API with streaming aggregation and background processing.

## Requirements
- Node.js 18+
- Redis (for BullMQ)

## Setup
1. Copy `.env.example` to `.env` and update values.
2. Start Redis (Docker example):
   ```bash
   docker run --name redis -p 6379:6379 redis:7
   ```
3. Install dependencies:
   ```bash
   npm i
   ```

## Run
- API:
  ```bash
  npm run dev
  ```
- Worker:
  ```bash
  npm run worker:dev
  ```

## Test
```bash
npm test
```

## API
- `POST /upload` (multipart/form-data, field `file`) -> `{ jobId }`
- `GET /jobs/:id` -> job state, progress, and result/error
- `GET /download/:resultId` (requires `x-api-key`) -> streamed CSV

Progress polling pattern: call `GET /jobs/:id` until state is `completed` and use `downloadUrl`.

## Algorithm & Efficiency
- Single-pass streaming over the CSV file using Node.js streams and `csv-parser`.
- Memory usage is O(D), where D is the number of unique departments (Map accumulation).
- Time complexity is O(N), where N is the number of rows.

## Security
- API key required via `x-api-key` header for downloads.
