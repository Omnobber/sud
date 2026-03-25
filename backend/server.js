// ═══════════════════════════════════════════════════
//  BELIMAA BACKEND — server.js
//  Node.js + Express + SQLite
//  Run: node server.js
// ═══════════════════════════════════════════════════

const express = require('express');
const cors = require('cors');
const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'belimaa-secret-change-in-production-2025';

// ── DATABASE SETUP ──────────────────────────────────
const db = new Database(path.join(__dirname, '../database/belimaa.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ── CREATE TABLES ───────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'customer',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price REAL NOT NULL,
    description TEXT,
    stock INTEGER DEFAULT 0,
    image_url TEXT,
    active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS enquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    service TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT DEFAULT 'new',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT,
    items TEXT NOT NULL,
    total REAL NOT NULL,
    status TEXT DEFAULT 'pending',
    payment_method TEXT,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'admin',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// ── SEED DEFAULT ADMIN ──────────────────────────────
const existingAdmin = db.prepare('SELECT id FROM admins WHERE email = ?').get('admin@belimaa.in');
if (!existingAdmin) {
  const hashed = bcrypt.hashSync('Belimaa@Admin2025', 10);
  db.prepare('INSERT INTO admins (name, email, password, role) VALUES (?, ?, ?, ?)').run(
    'Belimaa Admin', 'admin@belimaa.in', hashed, 'superadmin'
  );
  console.log('✅ Default admin created: admin@belimaa.in / Belimaa@Admin2025');
}

// ── MIDDLEWARE ──────────────────────────────────────
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'https://belimaa.in'],
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (HTML pages)
app.use(express.static(path.join(__dirname, '../frontend')));

// Rate limiter for auth endpoints
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 15, message: { error: 'Too many requests' } });

// ── AUTH MIDDLEWARE ─────────────────────────────────
function requireAuth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch { res.status(401).json({ error: 'Invalid token' }); }
}
function requireAdmin(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  try {
    const u = jwt.verify(token, JWT_SECRET);
    if (!['admin','superadmin'].includes(u.role)) return res.status(403).json({ error: 'Forbidden' });
    req.user = u;
    next();
  } catch { res.status(401).json({ error: 'Invalid token' }); }
}

// ══════════════════════════════════════════
//  PUBLIC API ROUTES
// ══════════════════════════════════════════

// ── CUSTOMER REGISTER ───────────────────
app.post('/api/auth/register', authLimiter, (req, res) => {
  const { name, email, phone, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return res.status(409).json({ error: 'Email already registered' });
  const hash = bcrypt.hashSync(password, 10);
  const result = db.prepare('INSERT INTO users (name,email,phone,password) VALUES (?,?,?,?)').run(name, email, phone || null, hash);
  const token = jwt.sign({ id: result.lastInsertRowid, email, role: 'customer' }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: result.lastInsertRowid, name, email, role: 'customer' } });
});

// ── CUSTOMER LOGIN ──────────────────────
app.post('/api/auth/login', authLimiter, (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Missing fields' });
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password)) return res.status(401).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ id: user.id, email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, name: user.name, email, role: user.role } });
});

// ── ADMIN LOGIN ─────────────────────────
app.post('/api/admin/login', authLimiter, (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Missing fields' });
  const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get(email);
  if (!admin || !bcrypt.compareSync(password, admin.password)) return res.status(401).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ id: admin.id, email, role: admin.role, name: admin.name }, JWT_SECRET, { expiresIn: '1d' });
  res.json({ token, admin: { id: admin.id, name: admin.name, email, role: admin.role } });
});

// ── SUBMIT ENQUIRY ──────────────────────
app.post('/api/enquiries', (req, res) => {
  const { name, email, phone, service, message } = req.body;
  if (!name || !email || !service || !message) return res.status(400).json({ error: 'Missing fields' });
  if (message.length < 10) return res.status(400).json({ error: 'Message too short' });
  const result = db.prepare('INSERT INTO enquiries (name,email,phone,service,message) VALUES (?,?,?,?,?)').run(name, email, phone || null, service, message);
  res.json({ success: true, id: result.lastInsertRowid, message: 'Enquiry submitted! We will reach out within 24 hours.' });
});

// ── GET PRODUCTS (public) ───────────────
app.get('/api/products', (req, res) => {
  const { category } = req.query;
  let products;
  if (category && category !== 'all') {
    products = db.prepare('SELECT * FROM products WHERE active=1 AND category=? ORDER BY id DESC').all(category);
  } else {
    products = db.prepare('SELECT * FROM products WHERE active=1 ORDER BY id DESC').all();
  }
  res.json(products);
});

// ══════════════════════════════════════════
//  ADMIN API ROUTES (protected)
// ══════════════════════════════════════════

// ── DASHBOARD STATS ─────────────────────
app.get('/api/admin/stats', requireAdmin, (req, res) => {
  const totalOrders = db.prepare('SELECT COUNT(*) as c FROM orders').get().c;
  const totalRevenue = db.prepare("SELECT COALESCE(SUM(total),0) as s FROM orders WHERE status != 'cancelled'").get().s;
  const totalCustomers = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  const pendingEnquiries = db.prepare("SELECT COUNT(*) as c FROM enquiries WHERE status='new'").get().c;
  const recentOrders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 5').all();
  const recentEnquiries = db.prepare('SELECT * FROM enquiries ORDER BY created_at DESC LIMIT 5').all();
  res.json({ totalOrders, totalRevenue, totalCustomers, pendingEnquiries, recentOrders, recentEnquiries });
});

// ── ENQUIRIES CRUD ──────────────────────
app.get('/api/admin/enquiries', requireAdmin, (req, res) => {
  res.json(db.prepare('SELECT * FROM enquiries ORDER BY created_at DESC').all());
});
app.patch('/api/admin/enquiries/:id', requireAdmin, (req, res) => {
  db.prepare('UPDATE enquiries SET status=? WHERE id=?').run(req.body.status, req.params.id);
  res.json({ success: true });
});
app.delete('/api/admin/enquiries/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM enquiries WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

// ── PRODUCTS CRUD ───────────────────────
app.get('/api/admin/products', requireAdmin, (req, res) => {
  res.json(db.prepare('SELECT * FROM products ORDER BY id DESC').all());
});
app.post('/api/admin/products', requireAdmin, (req, res) => {
  const { name, category, price, description, stock, image_url } = req.body;
  if (!name || !category || !price) return res.status(400).json({ error: 'Missing required fields' });
  const result = db.prepare('INSERT INTO products (name,category,price,description,stock,image_url) VALUES (?,?,?,?,?,?)').run(name, category, price, description || '', stock || 0, image_url || '');
  res.json({ success: true, id: result.lastInsertRowid });
});
app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const { name, category, price, description, stock, image_url, active } = req.body;
  db.prepare('UPDATE products SET name=?,category=?,price=?,description=?,stock=?,image_url=?,active=? WHERE id=?').run(name, category, price, description, stock, image_url, active ?? 1, req.params.id);
  res.json({ success: true });
});
app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM products WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

// ── ORDERS CRUD ─────────────────────────
app.get('/api/admin/orders', requireAdmin, (req, res) => {
  res.json(db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all());
});
app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  db.prepare('UPDATE orders SET status=? WHERE id=?').run(req.body.status, req.params.id);
  res.json({ success: true });
});
app.delete('/api/admin/orders/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM orders WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

// ── CUSTOMERS LIST ──────────────────────
app.get('/api/admin/customers', requireAdmin, (req, res) => {
  const customers = db.prepare('SELECT id,name,email,phone,role,created_at FROM users ORDER BY created_at DESC').all();
  res.json(customers);
});
app.delete('/api/admin/customers/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM users WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

// ── ADMIN PROFILE ───────────────────────
app.get('/api/admin/profile', requireAdmin, (req, res) => {
  const admin = db.prepare('SELECT id,name,email,role,created_at FROM admins WHERE id=?').get(req.user.id);
  res.json(admin);
});
app.put('/api/admin/profile', requireAdmin, (req, res) => {
  const { name, currentPassword, newPassword } = req.body;
  const admin = db.prepare('SELECT * FROM admins WHERE id=?').get(req.user.id);
  if (name) db.prepare('UPDATE admins SET name=? WHERE id=?').run(name, req.user.id);
  if (newPassword) {
    if (!bcrypt.compareSync(currentPassword || '', admin.password)) return res.status(400).json({ error: 'Incorrect current password' });
    db.prepare('UPDATE admins SET password=? WHERE id=?').run(bcrypt.hashSync(newPassword, 10), req.user.id);
  }
  res.json({ success: true });
});

// ── FALLBACK → serve index.html ─────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ── START SERVER ────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Belimaa server running at http://localhost:${PORT}`);
  console.log(`📋 Admin panel: http://localhost:${PORT}/admin.html`);
  console.log(`🔑 Admin login: admin@belimaa.in / Belimaa@Admin2025\n`);
});
