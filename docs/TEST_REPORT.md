# Test report

Generated 2026-12-13 with `npm run test:coverage` in each package.

## Backend (Jest + Supertest)
```
(node:483) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
PASS tests/booking.test.ts
PASS tests/events.test.ts
PASS tests/search.test.ts
PASS tests/auth.test.ts
PASS tests/errors.test.ts
PASS tests/config.test.ts
-----------------------|---------|----------|---------|---------|-------------------
File                   | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-----------------------|---------|----------|---------|---------|-------------------
All files              |   98.24 |     90.9 |   99.01 |   98.61 |                   
 src                   |   99.21 |    84.84 |   96.77 |    99.1 |                   
  app.ts               |   97.14 |        0 |   66.66 |   97.05 | 29                
  config.ts            |     100 |     92.3 |     100 |     100 | 11                
  db.ts                |     100 |      100 |     100 |     100 |                   
  errors.ts            |     100 |       50 |     100 |     100 | 21                
  validation.ts        |     100 |    88.23 |     100 |     100 | 91-98             
 src/middleware        |   85.71 |       75 |     100 |   85.18 |                   
  auth.ts              |      95 |       90 |     100 |     100 | 33                
  errorHandler.ts      |   73.33 |       50 |     100 |   69.23 | 27-34             
 src/repositories      |     100 |    97.05 |     100 |     100 |                   
  bookingRepository.ts |     100 |      100 |     100 |     100 |                   
  eventRepository.ts   |     100 |    96.42 |     100 |     100 | 88                
  userRepository.ts    |     100 |      100 |     100 |     100 |                   
 src/routes            |     100 |      100 |     100 |     100 |                   
  authRoutes.ts        |     100 |      100 |     100 |     100 |                   
  bookingRoutes.ts     |     100 |      100 |     100 |     100 |                   
  eventRoutes.ts       |     100 |      100 |     100 |     100 |                   
 src/services          |   98.96 |    95.91 |     100 |     100 |                   
  authService.ts       |   96.15 |    81.81 |     100 |     100 | 21,56             
  bookingService.ts    |     100 |      100 |     100 |     100 |                   
  eventService.ts      |     100 |      100 |     100 |     100 |                   
-----------------------|---------|----------|---------|---------|-------------------
Test Suites: 6 passed, 6 total
Tests:       86 passed, 86 total
Snapshots:   0 total
Time:        4.883 s, estimated 9 s
Ran all test suites.
```

## Frontend (Vitest + Testing Library)
```
 RUN  v3.2.7 /home/claude/event-ticket-booking/frontend
      Coverage enabled with v8
 ✓ src/components/BookDialog.test.tsx (5 tests) 261ms
 ✓ src/components/EventCard.test.tsx (4 tests) 137ms
 ✓ src/components/ProtectedRoute.test.tsx (4 tests) 35ms
 ✓ src/lib/format.test.ts (8 tests) 13ms
 ✓ src/api/client.test.ts (7 tests) 13ms
 Test Files  5 passed (5)
      Tests  28 passed (28)
   Start at  07:28:25
   Duration  6.14s (transform 190ms, setup 566ms, collect 592ms, tests 459ms, environment 2.44s, prepare 468ms)
 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   31.87 |    86.72 |    64.7 |   31.87 |                   
 src               |       0 |        0 |       0 |       0 |                   
  App.tsx          |       0 |        0 |       0 |       0 | 1-23              
 src/api           |   95.71 |    90.62 |   70.58 |   95.71 |                   
  client.ts        |   95.71 |    90.32 |   68.75 |   95.71 | 75,83,86          
  types.ts         |       0 |        0 |       0 |       0 |                   
 src/auth          |    85.1 |     87.5 |      60 |    85.1 |                   
  AuthContext.tsx  |    85.1 |     87.5 |      60 |    85.1 | 27-28,39-42,58    
 src/components    |   44.83 |    90.47 |   68.75 |   44.83 |                   
  BookDialog.tsx   |     100 |    93.33 |     100 |     100 | 30                
  EventCard.tsx    |     100 |      100 |     100 |     100 |                   
  ...ormDialog.tsx |       0 |        0 |       0 |       0 | 1-99              
  Feedback.tsx     |   41.17 |      100 |      25 |   41.17 | 10-12,16-18,22-25 
  FilterBar.tsx    |       0 |      100 |     100 |       0 | 4-82              
  Modal.tsx        |     100 |    85.71 |     100 |     100 | 23                
  Navbar.tsx       |       0 |        0 |       0 |       0 | 1-50              
  ...ctedRoute.tsx |     100 |      100 |     100 |     100 |                   
 src/lib           |   74.28 |    94.44 |    87.5 |   74.28 |                   
  format.ts        |     100 |      100 |     100 |     100 |                   
  useDebounced.ts  |       0 |        0 |       0 |       0 | 1-11              
 src/pages         |       0 |        0 |       0 |       0 |                   
  AdminPage.tsx    |       0 |        0 |       0 |       0 | 1-203             
  AuthPage.tsx     |       0 |        0 |       0 |       0 | 1-97              
  EventsPage.tsx   |       0 |        0 |       0 |       0 | 1-74              
  ...kingsPage.tsx |       0 |        0 |       0 |       0 | 1-102             
-------------------|---------|----------|---------|---------|-------------------
```
