const app = require('./app');
const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.error('JWT_SECRET is required in production. Set it in the process environment.');
  process.exit(1);
}
app.listen(PORT, '127.0.0.1', () => console.log(`CampusFix API running at http://localhost:${PORT}`));

