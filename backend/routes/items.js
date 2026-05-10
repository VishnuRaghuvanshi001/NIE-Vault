const express = require('express');
const multer = require('multer');
const path = require('path');
const db = require('../db');
const { requireLogin } = require('../middleware/auth');
const router = express.Router();

const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (req, file, cb) => { cb(null, /jpeg|jpg|png|webp/.test(path.extname(file.originalname).toLowerCase())); } });

router.get('/categories', async (req, res) => {
  try { const [rows] = await db.query('SELECT * FROM categories ORDER BY name'); res.json(rows); }
  catch (err) { res.status(500).json({ error: 'Server error.' }); }
});

router.get('/search', async (req, res) => {
  const { type, category_id, color, location, keyword, status = 'active' } = req.query;
  let sql = `SELECT i.item_id, i.report_type, i.status, i.color, i.location, i.description, i.item_date, i.item_time, i.image_path, i.created_at, i.user_id, c.name AS category_name, u.full_name, u.username FROM items i JOIN categories c ON i.category_id = c.category_id JOIN users u ON i.user_id = u.user_id WHERE i.status = ?`;
  const params = [status];
  if (type) { sql += ' AND i.report_type = ?'; params.push(type); }
  if (category_id) { sql += ' AND i.category_id = ?'; params.push(category_id); }
  if (color) { sql += ' AND i.color LIKE ?'; params.push('%' + color + '%'); }
  if (location) { sql += ' AND i.location LIKE ?'; params.push('%' + location + '%'); }
  if (keyword) { sql += ' AND MATCH(i.description) AGAINST(? IN BOOLEAN MODE)'; params.push(keyword); }
  sql += ' ORDER BY i.created_at DESC LIMIT 50';
  try { const [rows] = await db.query(sql, params); const safe = rows.map(({ verification_detail, ...rest }) => rest); res.json(safe); }
  catch (err) { console.error(err); res.status(500).json({ error: 'Search failed.' }); }
});

router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(`SELECT i.item_id, i.report_type, i.status, i.color, i.location, i.description, i.item_date, i.item_time, i.image_path, i.created_at, i.user_id, c.name AS category_name, u.full_name, u.username FROM items i JOIN categories c ON i.category_id = c.category_id JOIN users u ON i.user_id = u.user_id WHERE i.item_id = ?`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Item not found.' });
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: 'Server error.' }); }
});

router.post('/', requireLogin, upload.single('image'), async (req, res) => {
  const { report_type, category_id, color, location, description, item_date, item_time, verification_detail } = req.body;
  if (!report_type || !category_id || !location || !description || !item_date)
    return res.status(400).json({ error: 'Missing required fields.' });
  if (!['lost', 'found'].includes(report_type))
    return res.status(400).json({ error: 'report_type must be lost or found.' });
  const image_path = req.file ? req.file.filename : null;
  const vd = report_type === 'lost' ? (verification_detail || null) : null;
  try {
    const [result] = await db.query(`INSERT INTO items (user_id, category_id, report_type, color, location, description, item_date, item_time, image_path, verification_detail) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [req.session.userId, category_id, report_type, color || null, location, description, item_date, item_time || null, image_path, vd]);
    res.status(201).json({ message: 'Item posted.', itemId: result.insertId });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Server error.' }); }
});

router.patch('/:id/resolve', requireLogin, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT user_id FROM items WHERE item_id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Item not found.' });
    if (rows[0].user_id !== req.session.userId) return res.status(403).json({ error: 'Not your item.' });
    await db.query("UPDATE items SET status = 'resolved' WHERE item_id = ?", [req.params.id]);
    res.json({ message: 'Item marked as resolved.' });
  } catch (err) { res.status(500).json({ error: 'Server error.' }); }
});

router.delete('/:id', requireLogin, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT user_id FROM items WHERE item_id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Item not found.' });
    if (rows[0].user_id !== req.session.userId) return res.status(403).json({ error: 'Not your item.' });
    await db.query('DELETE FROM items WHERE item_id = ?', [req.params.id]);
    res.json({ message: 'Item deleted.' });
  } catch (err) { res.status(500).json({ error: 'Server error.' }); }
});

module.exports = router;