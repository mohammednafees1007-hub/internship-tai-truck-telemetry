// Copy into the dashboard application root and select app.cjs as the cPanel startup file.
// Build dist/server.cjs first. Passenger controls the listening endpoint.
process.env.TEST_MODE = '1';
const { createApp } = require('./dist/server.cjs');
createApp().listen(process.env.PORT || 3000);
