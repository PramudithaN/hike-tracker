# TrailMark

![Expo](https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-199900?style=for-the-badge&logo=leaflet&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-443E38?style=for-the-badge&logo=react&logoColor=white)

> A cross-platform mobile and web application for GPS hike tracking, route replay, summit logging, and trail leaderboards.

---

## About This Project

TrailMark is a cross-platform hiking companion built with React Native, Expo Router, TypeScript, and Supabase. It combines real-time device geolocation, battery-optimized background GPS tracking, and offline waypoint batching with an editorial light and dark (`#0b0d0c`) interface. Users can explore trails, record live routes on interactive maps (Google/Apple Maps on native and Leaflet/OpenStreetMap on web), replay completed hikes, earn milestone badges, and compare progress on the leaderboard.

---

## Features

- **Real-Time GPS Tracking & Battery Optimization** - Unified foreground location watching with accuracy (`<= 30 m`) and stationary jitter (`>= 8 m`) filtering, pause/resume hardware control, and OS-deferred background updates.
- **Offline Waypoint Queue & Batched Sync** - Buffers GPS waypoints locally in `AsyncStorage` and flushes to Supabase in batches (every 10 points or 60 seconds) to minimize cellular radio wakeups and prevent data loss.
- **Cross-Platform Interactive Maps** - Uses `react-native-maps` on iOS and Android and `Leaflet` with OpenStreetMap tiles on web, automatically centering on device location and prompting if GPS is disabled.
- **Adaptive Light & Dark Mode** - Follows the system theme by default with a manual `System | Light | Dark` switcher, featuring a `#0b0d0c` dark theme and matching dark map styling with green route lines.
- **Summit Logging & Route Replay** - Mark summit milestones mid-hike and tap any completed hike to inspect its recorded route, duration, distance, and elevation gain.
- **Achievements & Leaderboard** - Track milestone badges (such as "Trail Regular", "Mountain Goat", and "10K Club") and compare total hikes and best times against other hikers.
- **Authentication & Demo Mode** - Email/password sign-in, sign-up, and password reset powered by Supabase Auth, plus an instant Demo Mode for offline exploration.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | [Expo v54.0.35](https://expo.dev/) |
| Mobile & Web UI | [React Native v0.81.5](https://reactnative.dev/) |
| Navigation | [Expo Router v6](https://docs.expo.dev/router/introduction/) |
| Language | [TypeScript v5.3](https://www.typescriptlang.org/) |
| Backend & Auth | [Supabase](https://supabase.com/) |
| State Management | [Zustand v5](https://docs.pmnd.rs/zustand/) |
| Native Maps | [React Native Maps v1.20](https://github.com/react-native-maps/react-native-maps) |
| Web Maps | [Leaflet v1.9](https://leafletjs.com/) |
| Icons & Graphics | [Lucide React Native](https://lucide.dev/), [React Native SVG](https://github.com/software-mansion/react-native-svg), [Expo Linear Gradient](https://docs.expo.dev/versions/latest/sdk/linear-gradient/) |
| Testing | [Jest](https://jestjs.io/) & [jest-expo](https://docs.expo.dev/develop/unit-testing/) |

---

## Prerequisites

- [Node.js](https://nodejs.org/) **v18 or higher**
- [pnpm](https://pnpm.io/) (recommended) or npm
- [Git](https://git-scm.com/)
- [Expo Go](https://expo.dev/expo-go) or a development build for native device testing

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/PramudithaN/hike-tracker.git
cd hike-tracker
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Set up environment variables

Copy `.env.example` to `.env` in the project root and add your Supabase credentials:

```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 4. Start the development server

```bash
pnpm start
```

Or launch directly in the browser:

```bash
pnpm web
```

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `pnpm start` | Starts the Expo development server |
| `pnpm android` | Runs the app on a connected Android device or emulator |
| `pnpm ios` | Runs the app on an iOS simulator |
| `pnpm web` | Opens the app in a web browser |
| `pnpm typecheck` | Validates TypeScript types across the codebase |
| `pnpm test` | Runs automated Jest unit tests |

---

## Project Structure

```text
hike-tracker/
├── __tests__/                 # Jest unit tests (geo, store, achievements, offline queue)
├── android/                   # Native Android project configuration
├── app/                       # Expo Router screens and layouts
│   ├── (tabs)/                # Main navigation tabs (Explore, Hike, Leaders, Badges, Profile)
│   ├── hike/                  # Hike detail and route replay screen
│   └── auth/                  # Authentication and callback screens
├── assets/                    # Static assets (icons, splash screen)
├── components/                # Shared UI and platform-specific map components (WebLeafletMap)
├── lib/                       # Core business logic and integrations
│   ├── hooks/                 # Custom React hooks (unified foreground and background GPS)
│   ├── stubs/                 # Web/SSR module stubs
│   ├── supabase/              # Supabase client, queries, and demo mock data
│   ├── utils/                 # Geo metrics, jitter filter, offline queue, achievements
│   └── theme.ts               # Light and dark (#0b0d0c) design tokens and theme hook
├── scripts/                   # Development scripts and rule generators
├── store/                     # Zustand stores (auth, active hike, theme persistence)
├── supabase/                  # SQL schema and database migrations
└── types/                     # TypeScript interface definitions
```

---

## Connect with Me

- **GitHub**: [github.com/PramudithaN](https://github.com/PramudithaN)
- **LinkedIn**: [linkedin.com/in/pramuditha-nadun-612b1b204](https://linkedin.com/in/pramuditha-nadun-612b1b204)
- **Email**: pramudithanadun@gmail.com

---

*Developed by Pramuditha Nadun.*
