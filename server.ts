/**
 * FinRisk AI Server Entry Point
 * Compatible with development ("dev": "tsx server.ts")
 * and production deployment ("start": "node server.ts").
 */
if (process.env.NODE_ENV === 'production') {
  await import('./server.js');
} else {
  await import('./src/server/app.ts');
}
