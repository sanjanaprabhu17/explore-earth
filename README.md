# Explore Earth

A production-quality, interactive 3D travel exploration web application built with **React + Vite**, **Tailwind CSS**, **Globe.gl (Three.js)**, **Leaflet**, and an **Express + Gemini AI** backend.

## Features

- **Interactive 3D Earth Globe**: Realistic Earth texture with topology bump mapping, moving cloud layer, atmospheric glow, starfield background, country borders with hover tooltips, click-to-select highlighting, regional state/province borders when zoomed in, smooth fly-to animations, zoom, drag, and reset controls.
- **Destination Dashboard**:
  - **Overview**: Capital, coordinates, World Bank population, languages, currency, Open-Meteo time zone, and Wikipedia summary, history, and culture.
  - **Travel**: Wikivoyage attractions, activities, best time to visit, food, accommodation, transport, nearby places, and safety tips.
  - **Weather**: Open-Meteo current conditions, apparent temperature, humidity, wind, and 7-day forecast.
  - **Gallery & Map**: Wikimedia Commons photography (with artist & license attribution and lightbox) + interactive Leaflet OpenStreetMap view.
- **Search & Voice Input**: Debounced autocomplete across countries and Open-Meteo cities, keyboard navigation, and Web Speech API voice search.
- **AI Travel Guide & Budget Estimator**: Powered by Google Gemini via a rate-limited Express backend (keeping `GEMINI_API_KEY` secret). Remembers chat context and knows the selected destination. Includes an AI Budget Estimator clearly labelled as an AI estimate.
- **Compare, Favourites & Recommendations**: Side-by-side country comparison (`/compare`), `localStorage` favourites and recently explored history, and personalized destination recommendations based on saved favourites.
- **Performance & Accessibility**: Lazy-loaded dashboard tabs and images, API response caching with TTL, keyboard navigation, ARIA attributes, and `prefers-reduced-motion` support.

## Project Structure

```
Terra360/
├── client/                 # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/     # Globe, Navbar, SearchBar, Dashboard, AI, Compare, Favourites
│   │   │   └── tabs/       # Lazy-loaded Overview, Travel, Weather, GalleryMap tabs
│   │   ├── services/       # External API clients (World Bank, Wikipedia, Wikivoyage, Open-Meteo, Commons)
│   │   └── utils/          # Country normalization, TTL cache, localStorage, weather codes
│   └── vite.config.js
├── server/                 # Node.js + Express backend
│   ├── routes/ai.js        # Rate-limited Gemini AI chat & budget endpoints
│   └── index.js
├── .env.example
└── package.json
```

## Setup

1. **Install dependencies**:
   ```bash
   npm run install:all
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` in the project root and add your Gemini API key:
   ```bash
   cp .env.example .env
   ```
   ```env
   PORT=5000
   CLIENT_ORIGIN=http://localhost:5173
   GEMINI_API_KEY=your_actual_gemini_api_key
   GEMINI_MODEL=gemini-2.5-flash
   ```

3. **Run in development** (starts both Vite client on `:5173` and Express server on `:5000`):
   ```bash
   npm run dev
   ```

## Production Build & Deployment

1. Build the client bundle:
   ```bash
   npm run build
   ```
2. Start the Express server in production mode (serves both `/api/*` and `client/dist`):
   ```bash
   NODE_ENV=production npm start
   ```
3. Set `PORT`, `CLIENT_ORIGIN`, and `GEMINI_API_KEY` in your hosting platform's environment settings (e.g. Render, Railway, Fly.io, or a VPS).
