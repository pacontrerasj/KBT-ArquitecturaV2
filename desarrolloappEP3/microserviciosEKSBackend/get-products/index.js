const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const app = express();
if (!process.env.DB_HOST || !process.env.DB_PASS) { console.warn('['+ (process.env.SERVICE_NAME||'service') +'] DB env incompleta; configure DB_HOST/DB_USER/DB_PASS/DB_NAME'); }
app.use(cors());
app.use(express.json());
const PORT = process.env.PORT || 3001;
const dbConfig = { host: process.env.DB_HOST || 'localhost', user: process.env.DB_USER || 'admin', password: process.env.DB_PASS, database: process.env.DB_NAME || 'cleanmarket', port: process.env.DB_PORT || 3306 };
app.get('/api/products', async (req, res) => { try { const conn = await mysql.createConnection(dbConfig); const [rows] = await conn.execute('SELECT * FROM productos ORDER BY id DESC'); await conn.end(); res.json(rows); } catch (e) { res.status(500).json({ error: e.message }); } });
app.get('/api/products/:id', async (req, res) => { try { const conn = await mysql.createConnection(dbConfig); const [rows] = await conn.execute('SELECT * FROM productos WHERE id = ?', [req.params.id]); await conn.end(); if (rows.length === 0) return res.status(404).json({ error: 'No encontrado' }); res.json(rows[0]); } catch (e) { res.status(500).json({ error: e.message }); } });
app.get('/health', (req, res) => res.json({ status: 'OK', service: 'get-products' }));
app.listen(PORT, () => console.log(`[get-products] Puerto ${PORT}`));
// 2026 - Disenador asignatura: Ignacio A. Pastenet M.
