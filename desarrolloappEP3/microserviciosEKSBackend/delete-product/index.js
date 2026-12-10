const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const app = express();
if (!process.env.DB_HOST || !process.env.DB_PASS) { console.warn('['+ (process.env.SERVICE_NAME||'service') +'] DB env incompleta; configure DB_HOST/DB_USER/DB_PASS/DB_NAME'); }
app.use(cors());
app.use(express.json());
const PORT = process.env.PORT || 3004;
const dbConfig = { host: process.env.DB_HOST || 'localhost', user: process.env.DB_USER || 'admin', password: process.env.DB_PASS, database: process.env.DB_NAME || 'cleanmarket', port: process.env.DB_PORT || 3306 };
app.delete('/api/products/:id', async (req, res) => { try { const { id } = req.params; const conn = await mysql.createConnection(dbConfig); const [ex] = await conn.execute('SELECT * FROM productos WHERE id = ?', [id]); if (ex.length === 0) { await conn.end(); return res.status(404).json({ error: 'No encontrado' }); } await conn.execute('DELETE FROM productos WHERE id = ?', [id]); await conn.end(); res.json({ message: 'Eliminado', id: parseInt(id) }); } catch (e) { res.status(500).json({ error: e.message }); } });
app.get('/health', (req, res) => res.json({ status: 'OK', service: 'delete-product' }));
app.listen(PORT, () => console.log(`[delete-product] Puerto ${PORT}`));
// 2026 - Disenador asignatura: Ignacio A. Pastenet M.
