# LibraTrack

LibraTrack is a full-stack library management system with a React frontend and an Express + MongoDB backend.

The app now supports a deployable single-host setup:

- `client` builds the user interface
- `server` runs the API
- in production, the Node server also serves the built React app

## What Changed

- Added a real frontend instead of the default React starter page
- Made the backend ready for hosted deployment
- Removed unsafe secret fallbacks so environment variables are required
- Added a health endpoint at `/api/health`

## Local Development

1. Copy `.env.example` to `.env`
2. Set `MONGO_URI`
3. Set `JWT_SECRET`
4. Install dependencies:

```bash
npm run install:server
npm run install:client
```

5. Start the backend:

```bash
npm start
```

6. In a second terminal, start the React frontend:

```bash
npm start --prefix client
```

The frontend runs on `http://localhost:3000` and proxies API requests to `http://localhost:5000`.

## Production Deployment

This project is better suited for Render, Railway, or another Node host than GitHub Pages because it needs:

- an Express server
- MongoDB
- authentication

### Build command

```bash
npm run build
```

### Start command

```bash
npm start
```

### Required environment variables

- `MONGO_URI`
- `JWT_SECRET`
- `CLIENT_ORIGIN`
- `NODE_ENV=production`

In production, set `CLIENT_ORIGIN` to your public app URL, for example:

```bash
CLIENT_ORIGIN=https://your-app-name.onrender.com
```

## Seeding Books

To load the sample catalog from `server/books.json`:

```bash
npm run seed
```

## API Overview

- `GET /api/health`
- `GET /api/books`
- `GET /api/books/search?query=...`
- `POST /api/auth/register`
- `POST /api/auth/login`
- protected book circulation and admin routes under `/api/books`

## Security Note

Do not commit real secrets into the repository. Keep `MONGO_URI` and `JWT_SECRET` in environment variables only.
