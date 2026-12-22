# How does FoodRescue work end to end? {#how-it-works}

FoodRescue is an Expo app with an optional real backend. Screens read and write four Zustand stores; services keep that state fresh: a reactive event bus, a WebSocket sync client, a search pipeline, an offline cache, a courier simulator and a GPS watcher.

- Every screen reads the same stores; `remoteSync` syncs them with a Node server when one runs on the LAN.[](source:remote)
- `realtimeSync` is the local event bus; remote server events re-enter through it, so stores and screens never change.[](source:realtime)
- Search ranking, Haversine distance, the offline queue and the KTP check are the real algorithms — all local.[](source:searchPipe)[](source:geo)[](source:ktp)
- The admin area is role-gated and drives the same stores the customer tabs read.[](source:adminLayout)

@answer scope="Expo SDK 58 · Expo Router · commit e93f7ac · optional Node+WS sync server"
@meta locale=en
@source realtime title="realtimeSync.ts — event bus + remote bridge" path=src/services/realtimeSync.ts lines=104:203
@source remote title="remoteSync.ts — WS client + mirror" path=src/services/remoteSync.ts lines=54:176
@source serverSrc title="server/index.js — REST + WS broadcast" path=server/index.js lines=83:152
@source searchPipe title="searchPipeline.ts — RxJS operators" path=src/services/searchPipeline.ts lines=113:150
@source geo title="geo.ts — Haversine + adaptive interval" path=src/utils/geo.ts lines=9:38
@source booking title="listing/[id].tsx — booking flow" path=src/app/listing/[id].tsx lines=95:185
@source courier title="courierService.ts — delivery stages" path=src/services/courierService.ts lines=33:111
@source ktp title="courierService.ts — verifyKtpNumber" path=src/services/courierService.ts lines=131:151
@source offlineSrc title="offlineCache.ts — queue persistence" path=src/services/offlineCache.ts lines=61:92
@source adminLayout title="admin/_layout.tsx — role gate" path=src/app/admin/_layout.tsx lines=13:71
@source adminIndex title="admin/index.tsx — dashboard stats" path=src/app/admin/index.tsx lines=40:84
@source appStore title="useAppStore.ts — global state" path=src/store/useAppStore.ts lines=40:107
@source orderStore title="useOrderStore.ts — tracked orders" path=src/store/useOrderStore.ts lines=29:94

## How is the whole system wired? {#wiring span=12}

Five screens sit on Expo Router. They read `useAppStore` / `useAuthStore` / `useNotificationStore` / `useOrderStore` with selectors and mutate through store actions. Services below the stores wrap RxJS, WebSocket, AsyncStorage and device APIs; `src/data` supplies the seed inventory, demo accounts and couriers.

@diagram architecture id=system-map source=system.architecture.json title="FoodRescue system map"

@steps id=wiring-steps
| boot | realtimeSync | `initialize()` merges the `MOCK_LISTINGS` seed with the AsyncStorage snapshot, then marks the pipeline connected. | system-map | realtime |
| sync | remoteSync + server | On launch the app probes `http://<host>:8082`; if the Node server answers, a `SNAPSHOT` replaces inventory and every mutation broadcasts over `/ws`. | system-map | remote |
| state | Zustand stores | One immutable store: listings, user location, connection status, server flag, offline queue. | system-map | stores |
| courier | courierService | Confirmed bookings become tracked orders; timers walk the courier through delivery stages and notify each step. | system-map | services |
| admin | Admin dashboard | Reads stats and event streams; mutations go through the same store actions users trigger. | system-map | admin |
| device | Device APIs | GPS, SecureStore, FileSystem and OS notifications are the only things outside the JS sandbox. | system-map | platform |

## How does cross-device sync work? {#remote-sync}

`remoteSync.init()` first probes `/api/health`. Only when the server answers does the app open a WebSocket: the server immediately pushes a `SNAPSHOT`, and every later `LISTING_*` event is broadcast to all connected devices — emulator, web and phones on the LAN.[](source:remote)[](source:serverSrc)

| Piece | What it does | Where |
| --- | --- | --- |
| Probe + connect | 2.5 s health check, then `ws://<host>:8082/ws` with 10–15 s reconnect retry | `remoteSync.probe / connectWs`[](source:remote) |
| Server | REST CRUD on `/api/listings` + broadcast of `LISTING_CREATED/UPDATED/REMOVED` + connect-time `SNAPSHOT` | `server/index.js`[](source:serverSrc) |
| Inbound | Server events re-enter `realtimeSync.emit` — same handler as local events | `handleServerEvent`[](source:remote) |
| Outbound | `watchLocalMutations` diffs the store and mirrors add/status/remove via POST/PATCH/DELETE | `remoteSync.watchLocalMutations`[](source:remote) |
| Echo guard | `ownWrites` set + `applyingRemote` flag stop a device's own writes from re-notifying it | `remoteSync`[](source:remote) |

## How does the search algorithm work? {#search span=12}

Each keystroke becomes a criteria object. Three RxJS operators gate it, then one async function filters and sorts — and any superseded run is cancelled automatically.[](source:searchPipe)

@diagram dataflow id=search-flow source=search.dataflow.json title="Reactive search pipeline"

@steps id=search-steps
| input | Search UI | Typing or a chip tap pushes criteria into the pipeline's `BehaviorSubject`. | search-flow | ui |
| deb | debounceTime(300) | Waits 300 ms after the last keystroke, so bursts collapse into one run. | search-flow | debounce |
| dist | distinctUntilChanged | `areCriteriaEqual` drops criteria identical to the previous run. | search-flow | distinct |
| exec | switchMap → filter | Cancels the in-flight run, then matches query, category and status and sorts by distance, servings or expiry. | search-flow | exec |
| out | results$ → FlatList | The newest list renders; a failure emits an empty list instead of crashing. | search-flow | results |

## How does a booking become a delivery? {#booking span=12}

The booking screen is a small state machine. A guest detours through login, a short address loops back with an error, and an offline submit detours through the AsyncStorage queue. Confirmation creates a tracked `FoodOrder`; a KTP-verified courier then walks it to delivery.[](source:booking)[](source:courier)

@diagram lifecycle id=booking-flow source=booking.lifecycle.json title="Booking → delivery lifecycle"

@steps id=booking-steps
| open | Listing open | Only `available` listings show the **Book now** button; guests are sent to `/login` and returned by the `next` param. | booking-flow | open |
| form | Pickup address | Addresses under 5 characters bounce back with a field error; **Cancel** returns to idle. | booking-flow | form |
| pending | Donor review | A simulated ~5 s review; while offline, `RESERVE_LISTING` is also persisted to the queue. | booking-flow | pending |
| queued | Offline queue | The action survives restarts in AsyncStorage and shows in Orders and Admin → Activity. | booking-flow | queued |
| order | Tracked order | `addOrder` persists the order; `assignToOrder` picks a KTP-verified courier from the pool. | booking-flow | tracked |
| done | Delivered | Stage timers walk assigned → picked_up → en_route → delivered; the receiver's KTP is verified at handover. | booking-flow | delivered |

## How is distance computed? {#geo}

When GPS reports a new fix, `setUserLocation` re-stamps every listing's `distanceKm` through the pure Haversine function — that is what "nearest first" sorting reads.[](source:appStore)

@code source=geo language=ts

## How is the receiver's KTP verified? {#ktp-check}

At handover the Orders tab asks for the receiver's 16-digit KTP/NIK. `verifyKtpNumber` validates the structure — province code 11–94 and sane birth-date digits (+40 for women) — then `markKtpVerified` stamps `ktp_verified` on the order timeline.[](source:ktp)[](source:orderStore)

## What does the admin dashboard watch? {#admin-area}

`admin/_layout.tsx` renders the four tabs only for `role === 'admin'`; guests go to `/login`, customers back to `/`.[](source:adminLayout) Each tab reads the shared stores or the event bus directly.

| Screen | What it shows | What it drives |
| --- | --- | --- |
| Dashboard | KPI tiles (available, claimed, servings, queue), CO₂ = servings × 2.5 kg, last 5 events | `useAppStore` + `events$` subscription[](source:adminIndex) |
| Listings | Filter + search rows; transition, expire, remove | `updateListingStatus` · `removeListing` · `cacheListings` |
| Activity | Live event stream, sync-server status (LIVE/SIM), simulate disconnect, flush queue | `toggleConnection` · `syncOfflineQueue` · `serverConnected` |
| New listing | Publish form → store + notification + cache | `addListing` · `pushNotification` |

@callout level=note title="Honest scope"
| With `npm run server` the listing inventory syncs for real across devices. Still simulated: donor confirmation (~5 s timer), courier assignment and delivery stages (4–28 s timers), and `realtimeSync`'s broadcast/reconnect loop as the offline fallback.
