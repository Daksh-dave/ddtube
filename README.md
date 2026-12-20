# DDtube — Stream, Create & Connect in Motion

A full-stack video streaming and social creator platform built with **Node.js, Express 5, MongoDB (Mongoose), and Cloudinary** on the backend, paired with a **React 19, Vite, and Tailwind CSS v4** single-page application in [`frontend/`](./frontend).

---

## Table of Contents

- [Overview & Features](#overview--features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Environment Variables](#environment-variables)
- [Installation & Running Locally](#installation--running-locally)
- [Database Models](#database-models)
- [REST API Reference](#rest-api-reference)
- [Frontend Routes & Features](#frontend-routes--features)
- [Code Formatting & Linting](#code-formatting--linting)
- [Notes & Known Caveats](#notes--known-caveats)

---

## Overview & Features

### Backend (`src/`)
- **Authentication & User Profiles**: Registration with avatar/cover image upload, bcrypt password hashing, JWT Access & Refresh token rotation (cookies + `Authorization: Bearer` header), password updates, profile updates, watch history, and channel profiles.
- **Video Management**: Publish videos + thumbnails via Multer and Cloudinary, retrieve paginated/searchable/sortable video feeds, update metadata/thumbnails (with automatic Cloudinary cleanup), toggle publish status, and delete videos.
- **Social Engagement**:
  - **Comments**: Paginated video comments with create, update, and delete.
  - **Likes**: Toggle likes on videos, comments, and tweets; fetch paginated liked videos.
  - **Subscriptions**: Subscribe/unsubscribe to channels, view channel subscribers, and view subscribed channels.
  - **Tweets**: Create, fetch, update, and delete creator micro-posts with optional `coverPhoto` media.
- **Playlists**: Create, update, delete playlists, and add/remove videos.
- **Creator Dashboard & Healthcheck**: Aggregated channel analytics (subscribers, videos, views, likes, comments, tweets) and server health probe.

### Frontend (`frontend/`)
- **Interactive Discovery**:
  - Vintage **Retro CRT Television** player (`RetroTelevision.jsx`) with channel switching and paired audio sync.
  - Scroll-driven & draggable **3D Helix Video Gallery** (`HelixVideoGallery.jsx`) with a grid-view toggle.
  - Animated CRT warm-up `LoadingScreen`, category filtering (`Food`, `Places`, `Animals`, `Cars`, `Long Videos`), search, and trending sort.
- **Custom Video Player**: Variable playback speed (`0.5x–2.0x`), pixel-rate/resolution switcher (`180p–1080p`), loop, fullscreen, keyboard/stage overlays, likes, subscriptions, and comments.
- **Creator Studio & Library**: Protected routes for Upload Video (with upload progress), Creator Dashboard, Playlists, Liked Videos, and Watch History.
- **Theme & Demo Resilience**: Persistent light/dark theme toggle (`ThemeContext`) and curated `mockData.js` fallback content for browsing when the backend has no records or is offline.

---

## Architecture

```mermaid
flowchart LR
  Client["React 19 + Vite SPA (frontend/)"] -->|"Axios + Cookies / Bearer JWT (/api/v1)"| App["Express 5 App (src/App.js)"]
  App -->|"verifyjwt & Multer (public/temp)"| Routes["Route Handlers (src/routes/* & src/controllers/*)"]
  Routes -->|"Mongoose + Aggregate Paginate"| Mongo[("MongoDB Database: DDtube")]
  Routes -->|"Upload & Asset Cleanup"| Cloud["Cloudinary CDN"]
```

---

## Tech Stack

### Backend
| Category | Package / Tool | Version | Purpose |
| :--- | :--- | :--- | :--- |
| Runtime / Framework | `express` | `^5.2.1` | HTTP server & REST routing (CommonJS) |
| Database & ODM | `mongoose` | `^9.10.1` | MongoDB schema modeling & aggregations |
| Pagination | `mongoose-aggregate-paginate-v2` | `^1.1.5` | Paginated aggregation pipelines |
| Authentication | `jsonwebtoken`, `bcrypt`, `cookie-parser` | `^9.0.3`, `^6.0.0`, `^1.4.7` | JWT access/refresh tokens & password hashing |
| File Handling | `multer`, `cloudinary` | `^2.4.0`, `^2.11.0` | Multipart temp uploads (`public/temp`) & CDN storage |
| Middleware & Env | `cors`, `dotenv` | `^2.8.6`, `^18.0.1` | Cross-origin credentials & `.env` configuration |
| Dev Tooling | `nodemon`, `prettier` | `^3.1.14`, `^3.9.8` | Hot-reload dev server & code formatting |

### Frontend (`ddtube-frontend`)
| Category | Package / Tool | Version | Purpose |
| :--- | :--- | :--- | :--- |
| UI Framework | `react`, `react-dom` | `^19.3.1` | Component-based SPA |
| Bundler | `vite`, `@vitejs/plugin-react` | `^8.4.0`, `^6.3.0` | Dev server & production builds |
| Routing | `react-router-dom` | `^7.18.7` | Client-side routing & protected routes |
| HTTP Client | `axios` | `^1.21.1` | API requests with bearer token interceptor |
| Styling & Icons | `tailwindcss`, `@tailwindcss/vite`, `lucide-react` | `^4.3.5`, `^1.82.0` | Utility-first styling & icon set |
| Notifications | `react-hot-toast` | `^2.6.1` | Toast feedback notifications |
| Linting | `oxlint` | `^1.94.0` | React hooks & export linting |
| Additional Dep | `three` | `^0.187.0` | Declared in `frontend/package.json` |

---

## Project Structure

```text
Project.backend/
├── .env.sample                  # Starter environment template (PORT, MONGODB_URL)
├── .gitignore
├── .prettierignore
├── .prettierrc
├── package.json                 # Root backend manifest (CommonJS)
├── public/
│   └── temp/                    # Local Multer staging directory (.gitkeep)
├── src/
│   ├── App.js                   # Express middleware & /api/v1 route mounting
│   ├── constants.js             # Database name constant (DB_NAME = "DDtube")
│   ├── server.js                # Entry point: dotenv, DNS config, DB connect & listen
│   ├── controllers/             # Route controller logic (9 modules)
│   │   ├── comment.controller.js
│   │   ├── dashboard.controller.js
│   │   ├── healthcheck.controller.js
│   │   ├── like.controller.js
│   │   ├── playlist.controller.js
│   │   ├── subscription.controller.js
│   │   ├── tweet.controller.js
│   │   ├── user.controller.js
│   │   └── video.controller.js
│   ├── db/
│   │   └── index.js             # Mongoose connection to ${MONGODB_URL}/DDtube
│   ├── middlewares/
│   │   ├── auth.middleware.js   # JWT verification (cookie or Bearer token)
│   │   └── multer.js            # Disk upload destination: public/temp
│   ├── models/                  # Mongoose schemas (7 models)
│   │   ├── comment.model.js
│   │   ├── likes.model.js
│   │   ├── playlist.model.js
│   │   ├── subscriptions.model.js
│   │   ├── tweets.model.js
│   │   ├── user.model.js
│   │   └── video.model.js
│   ├── routes/                  # Express routers (9 route modules)
│   │   ├── comment.route.js
│   │   ├── dashboard.route.js
│   │   ├── health.route.js
│   │   ├── like.route.js
│   │   ├── playlist.route.js
│   │   ├── subscriptions.routes.js
│   │   ├── tweets.routes.js
│   │   ├── user.routes.js
│   │   └── video.routes.js
│   └── utils/
│       ├── ApiError.js          # Standard error class
│       ├── ApiResponse.js       # Standard response envelope
│       ├── asyncHandler.js      # Async controller error wrapper
│       └── cloudinary.js        # Cloudinary upload & temp file cleanup
└── frontend/                    # React + Vite frontend application
    ├── .oxlintrc.json
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    ├── vercel.json              # SPA rewrite rule for Vercel deployment
    ├── vite.config.js
    └── src/
        ├── App.jsx              # Layout shell, router & ProtectedRoute setup
        ├── main.jsx
        ├── api/axios.js         # Axios instance (baseURL + ddtube_token interceptor)
        ├── components/          # UI components (RetroTelevision, HelixVideoGallery, Navbar, etc.)
        ├── context/             # AuthContext, PlaybackContext, ThemeContext
        ├── data/mockData.js     # Curated fallback videos, comments & tweets
        ├── pages/               # Home, VideoPlayer, ChannelProfile, Dashboard, Tweets, etc.
        └── utils/videoPlayback.js
```

---

## Prerequisites

- **Node.js** (v18+ / LTS recommended) & **npm**
- **MongoDB** (MongoDB Atlas cluster or local MongoDB instance)
- **Cloudinary** account (for video, thumbnail, avatar, cover image, and tweet media uploads)

---

## Environment Variables

### Backend (`.env` in project root)

Create a `.env` file in the root directory (`Project.backend/.env`). Note that [`.env.sample`](./.env.sample) only lists `PORT` and `MONGODB_URL`, while the backend code reads all of the variables below:

| Variable | Required | Description / Example | Referenced In |
| :--- | :--- | :--- | :--- |
| `PORT` | Recommended | Server port. Defaults to `3000` in code, while frontend defaults to `9000` — set **`9000`** for local full-stack dev. | [`src/server.js`](./src/server.js) |
| `MONGODB_URL` | **Yes** | MongoDB base connection URI **without** trailing `/DDtube` (appended automatically). | [`src/db/index.js`](./src/db/index.js) |
| `CORS_ORIGIN` | **Yes** | Allowed frontend origin for credentialed requests (e.g., `http://localhost:5173`). | [`src/App.js`](./src/App.js) |
| `ACCESS_TOKEN_SECRECT` | **Yes** | Secret key for signing/verifying JWT access tokens (**note exact spelling `SECRECT`**). | [`src/models/user.model.js`](./src/models/user.model.js), [`src/middlewares/auth.middleware.js`](./src/middlewares/auth.middleware.js) |
| `ACCESS_TOKEN_EXPIRY` | **Yes** | JWT access token lifetime (e.g., `1d`). | [`src/models/user.model.js`](./src/models/user.model.js) |
| `REFRESH_TOKEN_SECRECT` | **Yes** | Secret key for signing/verifying JWT refresh tokens (**note exact spelling `SECRECT`**). | [`src/models/user.model.js`](./src/models/user.model.js), [`src/controllers/user.controller.js`](./src/controllers/user.controller.js) |
| `REFRESH_TOKEN_EXPIRY` | **Yes** | JWT refresh token lifetime (e.g., `10d`). | [`src/models/user.model.js`](./src/models/user.model.js) |
| `CLOUD_NAME` | **Yes** | Cloudinary cloud name. | [`src/utils/cloudinary.js`](./src/utils/cloudinary.js) |
| `CLOUDINARY_API_KEY` | **Yes** | Cloudinary API key. | [`src/utils/cloudinary.js`](./src/utils/cloudinary.js) |
| `CLOUDINARY_API_SECRET` | **Yes** | Cloudinary API secret. | [`src/utils/cloudinary.js`](./src/utils/cloudinary.js) |

Example `.env`:
```env
PORT=9000
MONGODB_URL=mongodb+srv://<username>:<password>@<cluster-url>
CORS_ORIGIN=http://localhost:5173

ACCESS_TOKEN_SECRECT=replace-with-a-strong-access-secret
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_SECRECT=replace-with-a-strong-refresh-secret
REFRESH_TOKEN_EXPIRY=10d

CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret
```

### Frontend (`frontend/.env` — optional)

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `VITE_API_URL` | No | `http://localhost:9000/api/v1` | Backend API base URL consumed by [`frontend/src/api/axios.js`](./frontend/src/api/axios.js). |

---

## Installation & Running Locally

### 1. Install Dependencies

From the repository root:
```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### 2. Start the Backend Server

```bash
# Development mode (nodemon)
npm run dev
```

Or run directly with Node:
```bash
node src/server.js
```

> By default, `src/server.js` loads `.env`, sets `dns.setServers(["8.8.8.8"])` for MongoDB SRV lookups, connects to the `DDtube` database, and starts Express on `process.env.PORT || 3000`.

### 3. Start the Frontend Dev Server

In a separate terminal:
```bash
cd frontend
npm run dev
```

- Frontend runs on Vite's default port (`http://localhost:5173`).
- Build for production with `npm run build` and preview with `npm run preview` inside `frontend/`.

---

## Database Models

All Mongoose schemas live in [`src/models/`](./src/models) and connect to database `DDtube` ([`src/constants.js`](./src/constants.js)):

| Model | File | Key Fields & Relationships |
| :--- | :--- | :--- |
| `User` | [`user.model.js`](./src/models/user.model.js) | `username` (unique, indexed), `email` (unique), `fullName` (indexed), `password` (`select: false`, bcrypt hashed), `avatar` (required), `coverImage`, `objectHistory` (`[Video]`), `refreshTokens` (`select: false`). Uses `mongooseAggregatePaginate`. |
| `Video` | [`video.model.js`](./src/models/video.model.js) | `video`, `videoPublicId`, `thumbnail`, `thumbnailPublicId`, `title`, `description`, `duration`, `view` (default `0`), `isPublished` (default `true`), `owner` (`User`). Uses `mongooseAggregatePaginate`. |
| `Comment` | [`comment.model.js`](./src/models/comment.model.js) | `content`, `video` (ref `"video"`), `owner` (`User`). Uses `mongooseAggregatePaginate`. |
| `Likes` | [`likes.model.js`](./src/models/likes.model.js) | `video` (ref `"video"`), `comment` (`Comment`), `tweet` (`Tweets`), `likedBy` (`User`). |
| `Playlist` | [`playlist.model.js`](./src/models/playlist.model.js) | `name`, `description`, `videos` (`[Video]`), `owner` (`User`). |
| `Subscriptions` | [`subscriptions.model.js`](./src/models/subscriptions.model.js) | `subscriber` (`User`), `channel` (`User`). |
| `Tweets` | [`tweets.model.js`](./src/models/tweets.model.js) | `content`, `owner` (`User`), `coverPhoto`, `coverPhotoId`. |

---

## REST API Reference

Base URL (local): `http://localhost:9000/api/v1`

- **Response Envelope** ([`ApiResponse.js`](./src/utils/ApiResponse.js)): `{ statuscode, data, message, success }`
- **Error Envelope** ([`ApiError.js`](./src/utils/ApiError.js)): `{ statusCode, data: null, message, success: false, errors }`
- **Authentication** ([`auth.middleware.js`](./src/middlewares/auth.middleware.js)): Reads JWT from `req.cookies.AccessToken` or `Authorization: Bearer <token>`.

### Healthcheck & Root
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Basic root check (`"Hello DD"`). |
| `GET` | `/api/v1/healthcheck/healthcheck` | Public | Returns `{ statuscode: 200, message: "Server is healthy" }`. |

### Users (`/api/v1/users`)
| Method | Endpoint | Auth | Payload / Params |
| :--- | :--- | :--- | :--- |
| `POST` | `/register` | Public | `multipart/form-data`: `fullName`, `email`, `username`, `password`, `avatar` (file, required), `coverImage` (file, optional) |
| `POST` | `/login` | Public | JSON: `{ email, password }` (sets `AccessToken` & `RefreshToken` cookies + returns tokens in `data`) |
| `POST` | `/logout` | JWT | Clears refresh token in DB & auth cookies |
| `POST` | `/refreshToken` | Token | `RefreshToken` cookie or JSON body `{ RefreshToken }` |
| `POST` | `/updatepassword` | JWT | JSON: `{ oldPassword, newPassword }` |
| `GET` | `/getcurrentuser` | JWT | Returns authenticated `req.user` |
| `PATCH` | `/updateuserdetails` | JWT | JSON: `{ newEmail, fullName }` |
| `PATCH` | `/updateavatar` | JWT | `multipart/form-data`: `avatar` (file) |
| `PATCH` | `/updatecoverImage` | JWT | `multipart/form-data`: `CoverImage` (file — **capital `C`**) |
| `GET` | `/:username/getuserchannelprofile` | JWT | Path param `:username` |
| `GET` | `/getwatchhistory` | JWT | Returns watch history for authenticated user |

### Videos (`/api/v1/videos`)
| Method | Endpoint | Auth | Payload / Params |
| :--- | :--- | :--- | :--- |
| `GET` | `/getallvideo` | Public | Query: `page`, `limit`, `query`, `sortBy`, `sortType`, `userId` |
| `POST` | `/publishvideo` | JWT | `multipart/form-data`: `title`, `description`, `video` (file), `thumbnail` (file) |
| `GET` | `/:videoId` | Public | Path param `:videoId` |
| `PATCH` | `/:videoId/updatedetails` | JWT (Owner) | `multipart/form-data`: optional `title`, `description`, `thumbnail` (file) |
| `DELETE` | `/:videoId/deletevideo` | JWT (Owner) | Deletes DB doc + Cloudinary video & thumbnail |
| `PATCH` | `/:videoId/togglePublish` | JWT (Owner) | Toggles `isPublished` boolean |

### Subscriptions (`/api/v1/subscriptions`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `PATCH` | `/:channelId/togglesubscription` | JWT | Subscribe or unsubscribe to `:channelId` |
| `GET` | `/:channelId/getchannelsubscriber` | JWT | Fetch subscribers for `:channelId` |
| `GET` | `/getsubscribedchannel` | JWT | Fetch channels subscribed to by current user |

### Tweets (`/api/v1/tweets`)
| Method | Endpoint | Auth | Payload / Params |
| :--- | :--- | :--- | :--- |
| `POST` | `/createtweet` | JWT | `multipart/form-data`: `content`, optional `coverPhoto` (file) |
| `GET` | `/getusertweets` | JWT | Fetch tweets owned by current user |
| `PATCH` | `/:tweetId/updatetweet` | JWT (Owner) | `multipart/form-data`: optional `content`, optional `coverPhoto` (file) |
| `DELETE` | `/:tweetId/deletetweet` | JWT | Deletes tweet (and Cloudinary `coverPhoto` if present) |

### Playlists (`/api/v1/playlists`)
| Method | Endpoint | Auth | Payload / Params |
| :--- | :--- | :--- | :--- |
| `POST` | `/createplaylist` | JWT | JSON: `{ name, description }` |
| `GET` | `/:userId/getuserplaylists` | JWT | Fetch playlists owned by `:userId` |
| `GET` | `/:playlistId/getplaylistbyid` | JWT | Fetch playlist details with populated videos |
| `POST` | `/:playlistId/:videoId/addvideoinplaylist` | JWT (Owner) | Add `:videoId` to `:playlistId` |
| `POST` | `/:playlistId/:videoId/deletevideofromplaylist` | JWT (Owner) | Remove `:videoId` from `:playlistId` |
| `DELETE` | `/:playlistId/deleteplaylist` | JWT (Owner) | Delete playlist |
| `PATCH` | `/:playlistId/updateplaylist` | JWT (Owner) | JSON: optional `{ name, description }` |

### Comments (`/api/v1/comments`)
| Method | Endpoint | Auth | Payload / Params |
| :--- | :--- | :--- | :--- |
| `GET` | `/:videoId/getallcomments` | JWT | Query: `page`, `limit` |
| `POST` | `/:videoId/addcomment` | JWT | JSON: `{ content }` |
| `PATCH` | `/:commentId/updatecomment` | JWT (Owner) | JSON: `{ content }` |
| `DELETE` | `/:commentId/deletecomment` | JWT (Owner) | Delete comment |

### Likes (`/api/v1/likes`)
| Method | Endpoint | Auth | Payload / Params |
| :--- | :--- | :--- | :--- |
| `POST` | `/:videoId/togglevideolike` | JWT | Toggle like on video `:videoId` |
| `POST` | `/:tweetsId/toggletweetlike` | JWT | Toggle like on tweet `:tweetsId` |
| `POST` | `/:commentId/togglecommentlike` | JWT | Toggle like on comment `:commentId` |
| `GET` | `/getlikedvideo` | JWT | Query: `page`, `limit` |

### Dashboard (`/api/v1/dashboard`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/getchannelstats` | JWT | Aggregated channel stats (subscribers, videos, views, likes, comments, tweets) |
| `GET` | `/getchannelvideos` | JWT | Paginated videos owned by current user (`page`, `limit`) |

---

## Frontend Routes & Features

Defined in [`frontend/src/App.jsx`](./frontend/src/App.jsx):

| Path | Access | Page |
| :--- | :--- | :--- |
| `/` | Public | `Home` — Retro CRT TV hero, category/search/trending filters, 3D Helix & Grid galleries |
| `/video/:videoId` | Public | `VideoPlayer` — Custom playback stage (`0.5x–2.0x` speed, pixel-rate selector, comments, likes, subscribe) |
| `/channel/:username` | Public | `ChannelProfile` — Channel banner, stats, videos & tweets tabs |
| `/tweets` | Public | `Tweets` — Video & image tweet feed + composer |
| `/login` | Public | `Login` — Email/password login (`ddtube_token` stored in `localStorage`) |
| `/register` | Public | `Register` — Account signup with avatar & optional cover image upload |
| `/playlists` | Protected | `Playlists` — View & create playlists |
| `/dashboard` | Protected | `Dashboard` — Creator analytics cards, weekly bar chart & uploaded video list |
| `/liked` | Protected | `LikedVideos` — User's liked videos grid |
| `/history` | Protected | `WatchHistory` — User's watch history grid |
| `/upload` | Protected | `UploadVideo` — Video & thumbnail uploader with progress tracking |

**Vercel SPA Deployment**: [`frontend/vercel.json`](./frontend/vercel.json) rewrites all routes to `/index.html`. Set `VITE_API_URL` in Vercel environment variables to point to your deployed backend `/api/v1` endpoint, and configure `CORS_ORIGIN` on the backend accordingly.

---

## Code Formatting & Linting

- **Backend Prettier config** ([`.prettierrc`](./.prettierrc)): double quotes, 2-space indentation, ES5 trailing commas, semicolons enabled.
- **Frontend Oxlint** ([`frontend/.oxlintrc.json`](./frontend/.oxlintrc.json)):
  ```bash
  cd frontend
  npm run lint
  ```
- **Tests**: Root `npm test` currently exits with `"Error: no test specified"` (no automated test suite is configured yet).

---

## Notes & Known Caveats

Documented directly from the current implementation so developers can account for them without surprises:

- **Env Var Spellings**: Use `ACCESS_TOKEN_SECRECT` and `REFRESH_TOKEN_SECRECT` (spelled `SECRECT`) in `.env` to match [`user.model.js`](./src/models/user.model.js), [`auth.middleware.js`](./src/middlewares/auth.middleware.js), and [`user.controller.js`](./src/controllers/user.controller.js).
- **Port Fallback Logging**: [`src/server.js`](./src/server.js) listens on `process.env.PORT || 3000`, while its console message logs `process.env.PORT || 8000`; set `PORT=9000` to align with the frontend Axios default.
- **Cookies Over HTTP**: `loginUser` and `refreshAccessToken` set cookies with `{ httpOnly: true, secure: true }`, so local HTTP dev relies on the frontend sending the `Authorization: Bearer` token from `localStorage` (`ddtube_token`).
- **Controller Quirks**:
  - `PATCH /api/v1/users/updatecoverImage` reads `upload.single("CoverImage")` (capital `C`).
  - `getWatchHistory` in [`user.controller.js`](./src/controllers/user.controller.js) constructs `User.aggregate(...)` without `await`.
  - `getUserChannelProfile` in [`user.controller.js`](./src/controllers/user.controller.js) uses `$lookup` with `from: "Subscriptions"` and `foreignField: "subscribes"` (schema defines `subscriber` on collection `subscriptions`).
  - `getUserPlaylists` in [`playlist.controller.js`](./src/controllers/playlist.controller.js) projects only `owner.username` and `owner.avatar` inside its nested `$lookup` pipeline, and `getChannelStats` returns `totalview` while `Dashboard.jsx` reads `totalViews`.
  - `deleteTweet` in [`tweet.controller.js`](./src/controllers/tweet.controller.js) checks tweet existence without verifying `tweet.owner`.
