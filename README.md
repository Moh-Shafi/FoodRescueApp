# FoodRescue — Zero-Waste Food Redistribution Network

**Mobile Programming — Major Project (Tugas Besar), Meetings 9–15**

> **Topic C: Zero-Waste Food Redistribution Network (SDG 12 — Responsible Consumption)**
>
> A platform that connects restaurants, hotels, and grocery stores with **surplus food that is still safe to eat** to orphanages and communities in need — reducing food waste while fighting hunger.

---

## The Problem

Every day, food businesses discard large amounts of edible surplus food at closing time. At the same time, many communities face food insecurity. FoodRescue is designed to bridge that gap with a location-aware mobile app: donors publish surplus listings and receivers discover nearby available food through an interactive map. The current project uses local sample inventory and simulated real-time events; a production backend and live multi-device synchronization are not connected yet.

## Key Features

| Feature | Status |
|---|---|
| Interactive map of surplus listings (react-native-maps) | ✅ Implemented |
| Real-time location tracking with adaptive sampling | ✅ Implemented |
| Haversine distance calculation & nearest-first matching | ✅ Implemented |
| Custom map markers for food listings | ✅ Implemented |
| Debounced reactive search & filter (RxJS pipeline) | ✅ Implemented |
| Local RxJS event stream and interactive Milestone 3 demo | ✅ Implemented (simulated/local) |
| Cached listings & persistent offline action queue (AsyncStorage) | ✅ Implemented (local simulation) |
| Encrypted credential storage (expo-secure-store) | 🔧 Service ready |
| Scoped local document storage (expo-file-system) | 🔧 Service available |
| Courier tracking & KTP verification | 📋 Planned |
| Impact analytics dashboard | 📋 Planned |
| Responsive portrait/landscape layouts | ✅ Implemented |
| Reanimated micro-interactions | ✅ Implemented |
| Keyboard handling, safe areas & skeleton loaders | ✅ Implemented |
| Production backend & server-side real-time synchronization | 📋 Planned |

## Tech Stack

- **Framework:** React Native + Expo SDK 58 (Expo Go compatible)
- **Navigation:** Expo Router (file-based, `src/app/`)
- **State management:** Zustand (UDF — single source of truth, selector-based reads)
- **Maps & LBS:** react-native-maps, expo-location
- **Reactive data:** RxJS (`debounceTime`, `distinctUntilChanged`, `switchMap`)
- **Security & storage:** expo-secure-store, expo-file-system, AsyncStorage
- **Responsive UI:** React Native Flexbox and `useWindowDimensions`
- **Animations:** `react-native-reanimated` 4 and `react-native-worklets`
- **Safe areas:** `react-native-safe-area-context`
- **Performance:** React.memo, useMemo/useCallback, subscription cleanup on unmount
- **Tooling:** TypeScript, ESLint (eslint-config-expo), Expo CLI, EAS Build (planned)

## Architecture

```
src/
├── app/                  # Expo Router screens (routes only)
│   ├── _layout.tsx       # Stack navigator + SafeAreaProvider
│   ├── index.tsx         # Map screen: tracking, markers, nearest list, NetworkStatusBar
│   ├── search.tsx        # RxJS-powered search & multi-criteria filter
│   └── listing/[id].tsx  # Listing detail + reserve & offline queue fallback
├── components/           # Reusable UI, Animated/ and Skeleton/ components
├── data/                 # Mock inventory until backend is wired
├── hooks/                # useLocationTracking, useResponsiveLayout
├── services/             # secureStore, fileStorage, searchPipeline, realtimeSync, offlineCache
├── store/                # Zustand store (immutable updates, connection status, offline queue)
├── types/                # Shared domain types & realtime/offline contracts
└── utils/                # geo.ts — Haversine + distance formatting
```

Separation of concerns: **screens** handle UI only, **hooks** own platform side-effects, **services** wrap native/storage/realtime APIs, **store** owns state, **utils** hold pure functions (e.g. Haversine — unit-testable).

## Milestone 3: Real-Time Data Pipeline & Background Task Processing (Sub-CPMK 9)

Pertemuan 11 focuses on advanced reactive data streams, real-time synchronization, and graceful degradation during network disruption:

1. **RxJS Search & Filter Pipeline (`src/services/searchPipeline.ts`):**
   - **`debounceTime(300)`**: Prevents excessive filtering cycles while the user is actively typing.
   - **`distinctUntilChanged(areCriteriaEqual)`**: Suppresses identical emissions when query, category, or status parameters have not changed.
   - **`switchMap(executeFilterAsync)`**: Automatically cancels in-flight async search tasks when newer search criteria are emitted, eliminating race conditions.
   - Supports multi-criteria filtering: category chips (`Cooked meals`, `Bakery`, `Buffet`, `Produce`), status (`all`, `available`, `claimed`), and sort ordering (`distance`, `servings`, `expiry`).

2. **Real-Time Data Integration (`src/services/realtimeSync.ts`):**
   - Implements a reactive event stream (`Observable<RealtimeEvent>`) powered by RxJS `Subject` and `BehaviorSubject`.
   - Real-time broadcasts for newly published donations (`LISTING_CREATED`), online status updates (`LISTING_CLAIMED`), and cache invalidations update map markers and listing cards without requiring screen refresh.

3. **Graceful Offline Fallbacks & Action Queue (`src/services/offlineCache.ts`):**
   - **Local Storage Cache**: Automatically caches food listings in `@react-native-async-storage/async-storage`. If network drops, the application falls back immediately to cached data.
   - **Offline Action Queue**: Reservations made while offline are saved to an persistent offline queue and optimistically reflected in the UI.
   - **Reconnect Demo**: The demo simulates reconnection and local queue processing. Server delivery and server confirmation require a future backend integration.

4. **Live Class Presentation & Demo Controller (`src/components/Milestone3DemoModal.tsx`):**
   - Tap **`⚡ Demo M3`** in the status bar on any screen to launch interactive controls for defense:
     - **📡 Broadcast New Surplus Listing**: Demonstrates instantaneous real-time arrival of new listings.
     - **🏷️ Broadcast Listing Claimed**: Demonstrates real-time state mutation across devices.
     - **🔌 Simulate Network Disconnect**: Switches app to offline mode to demonstrate cached listing persistence and offline reservation queuing.
     - **🟢 Reconnect & Sync Queue**: Restores connection and flushes queued offline actions.

## Milestone Progress

| Meeting | Milestone | Deliverables | Status |
|---|---|---|---|
| 9 | LBS & Interactive Mapping | Maps, location tracking, custom markers, Haversine distance | ✅ Implemented |
| 10 | Offline-First & Secure Storage | Secure Store and File System service modules; local cache/queue | 🔧 Services available; workflow integration can be extended |
| 11 | Reactive Data Pipeline & Offline Demo | RxJS search, local event stream, offline cache and demo queue | ✅ Implemented (local simulation; no remote backend) |
| 12 | Advanced UI & Responsiveness | Responsive layouts, rotation, Reanimated, keyboard handling, safe areas, skeletons | ✅ Implemented |
| 13 | AI Vibe Coding & 16ms Audit | Refactor pass, Architect's Audit (errors, fallbacks, zero-leak cleanup), memoization profiling | 📋 Planned |
| 14 | Testing & EAS Build | Unit tests for geo/store, component tests, APK via EAS | 📋 Planned |
| 15 | Final Integration & Defense | Clean repo, AIK report, live demo | 📋 Planned |

## Rubric Self-Assessment

- **Architecture & Zustand UDF (20%)** — the project separates screens, components, hooks, services and utilities. Review immutable updates and selector usage during the Milestone 13 audit.
- **Hardware, Security & LBS (25%)** — interactive map, location tracking and Haversine calculations are implemented; secure-store and file-storage service modules are available. Verify end-to-end use for the final assessment.
- **60 FPS & 16ms Mandate (20%)** — memoization and lightweight Reanimated interactions are used in relevant UI areas. FPS profiling and a complete memory-leak audit remain part of Milestone 13.
- **Vibe Coding & AIK Report (15%)** — structured AI-assisted development, Architect’s Audit evidence and the AIK reflection report remain to be documented and completed.
- **Testing & Build (10%)** — utility functions are structured for testing; formal automated tests and a distributable EAS build remain planned.
- **Demo & Q&A (10%)** — demonstrate the app on a physical device and explain the implemented flows and their current simulation boundaries.

## AIK Values (Ikhlas, Itqan, Amanah)

- **Ikhlas** — the app is built to serve a real social need, not as a technical exercise.
- **Itqan** — precision in spatial computation (Haversine), adaptive sampling, and clean unsubscribe logic.
- **Amanah** — donor and receiver data handled responsibly; sensitive credentials only in hardware-backed secure storage.

## Getting Started

```bash
npm install
npx expo start
```

Scan the QR code with **Expo Go** compatible with SDK 58. On first launch tap **Enable Tracking** and grant location permission so the map can access your position.

> **Notes:** `react-native-maps` and real GPS/location behavior should be tested on a physical device; the web route is a fallback. Node.js 22 or newer is recommended. After changing orientation/native configuration, create a fresh native/EAS build and verify it on a physical Android device. The Milestone 3 event stream and reconnect demo are local simulations, not production server synchronization.

## License

Academic project — Mobile Programming, class A.

## Milestone 4 — Advanced UI Polish, Animations & Responsiveness

The Milestone 4 implementation adds:

- Responsive map/list composition using `useWindowDimensions` through `useResponsiveLayout`.
- Portrait layout with the map above a horizontal nearby-listings rail; landscape layout with the map beside a vertical listings panel.
- `orientation: "default"` and Android keyboard resize behavior in `app.json` so the app can respond to device rotation and the on-screen keyboard.
- Reanimated micro-interactions for listing cards, map markers, the reservation action, and a short detail-screen entrance transition.
- A reusable animated skeleton component for the home inventory and search results while their initial data is being prepared.
- `KeyboardAvoidingView` on the search screen and continued use of the single root `SafeAreaProvider`.

### Verify Milestone 4

1. Restart Expo after the `app.json` change: `npx expo start -c`.
2. Open the app on a physical device and rotate between portrait and landscape.
3. Confirm the map/list panel changes composition without clipping or overflow.
4. Open Search, focus the search field, type a query, and confirm the input and results remain usable while the keyboard is visible.
5. Confirm skeleton placeholders appear only during initial inventory/search loading and are replaced by real listing cards.
6. Tap listing cards, map markers, and Reserve Pickup; confirm the press feedback is subtle and the existing navigation/reservation behavior is preserved.
7. Repeat the Milestone 9–11 GPS, reservation, RxJS, and offline demo checks to catch regressions.

For a release build after changing orientation/native configuration, create a fresh Expo/EAS build and verify it on a physical Android device.
