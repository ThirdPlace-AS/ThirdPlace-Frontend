/* global afterAll, jest */
// A toast shown after a sheet closes (showToastAfterSheet) waits 240 ms on a
// real timer. When a test file ends inside that window, the timer used to fire
// after Jest had torn the file's modules down and failed the whole file at
// random ("Cannot read properties of undefined (reading 'default')" from React
// Native's lazy getters, Jest 30 / RN 0.88). Let such timers run first.
afterAll(async () => {
  jest.useRealTimers();
  await new Promise((resolve) => setTimeout(resolve, 300));
});
