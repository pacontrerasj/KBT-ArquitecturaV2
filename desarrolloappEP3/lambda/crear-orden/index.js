// CleanMarket - Lambda crear-orden (EFT)
// Crea orden pendiente, la persiste en MySQL y publica en SQS para procesamiento asincrono.
const crypto = require('crypto');
const mysql = require('mysql2/promise');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, QueryCommand, GetCommand } = require('@aws-sdk/lib-dynamodb');
const { SQSClient, SendMessageCommand } = require('@aws-sdk/client-sqs');

const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);
const sqsClient = new SQSClient({});
const TABLE_NAME = process.env.TABLE_NAME || 'cleanmarket-cart';
const QUEUE_URL = process.env.QUEUE_URL;
const DB_CFG = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASS,
  database: process.env.DB_NAME || 'cleanmarket',
  port: parseInt(process.env.DB_PORT || '3306', 10)
};
const CORS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
  'Access-Control-Allow-Methods': 'POST,GET,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

exports.handler = async (event) => {
  const method = event.httpMethod || event.requestContext?.http?.method;
  try {
    if (method === 'OPTIONS') return resp(200, { ok: true });

    // Consulta de estado de orden (confirmacion real para frontend polling)
    if (method === 'GET') {
      const orderId = event.pathParameters?.orderId || event.queryStringParameters?.orderId;
      if (!orderId) return resp(400, { error: 'Parametro requerido: orderId' });
      const conn = await mysql.createConnection(DB_CFG);
      const [rows] = await conn.execute(
        'SELECT order_id, user_id, total, estado, created_at, processed_at FROM ordenes WHERE order_id = ? LIMIT 1',
        [orderId]
      );
      await conn.end();
      if (!rows.length) return resp(404, { error: 'Orden no encontrada', orderId });
      const o = rows[0];
      return resp(200, { orderId: o.order_id, userId: o.user_id, total: Number(o.total), estado: o.estado, createdAt: o.created_at, processedAt: o.processed_at });
    }

    if (method !== 'POST') return resp(405, { error: 'Metodo no permitido' });

    const body = JSON.parse(event.body || '{}');
    const userId = body.userId;
    if (!userId) return resp(400, { error: 'Campo obligatorio: userId' });
    if (!QUEUE_URL) return resp(500, { error: 'QUEUE_URL no configurada' });

    const cartResult = await docClient.send(new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: 'userId = :uid',
      ExpressionAttributeValues: { ':uid': String(userId) }
    }));
    const cartItems = cartResult.Items || [];
    if (cartItems.length === 0) return resp(400, { error: 'Carrito vacio', userId });

    // Recalcular total desde precios actuales del catalogo (RDS) para no confiar en el navegador.
    const conn = await mysql.createConnection(DB_CFG);
    try {
      const ids = cartItems.map(i => String(i.productId));
      const placeholders = ids.map(() => '?').join(',');
      const [prodRows] = await conn.execute(`SELECT id, nombre, precio, stock FROM productos WHERE id IN (${placeholders})`, ids);
      const byId = new Map(prodRows.map(p => [String(p.id), p]));
      const items = [];
      for (const c of cartItems) {
        const p = byId.get(String(c.productId));
        if (!p) return resp(400, { error: `Producto no existe: ${c.productId}` });
        const cantidad = Number(c.cantidad);
        if (!Number.isFinite(cantidad) || cantidad <= 0) return resp(400, { error: `Cantidad invalida para producto ${c.productId}` });
        if (Number(p.stock) < cantidad) return resp(409, { error: `Stock insuficiente para ${p.nombre}` });
        items.push({ productId: String(p.id), nombre: p.nombre, precio: Number(p.precio), cantidad });
      }
      const total = items.reduce((sum, i) => sum + (i.precio * i.cantidad), 0);
      const orderId = `ORD-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
      const createdAt = new Date().toISOString();

      // Persistir como pendiente (idempotencia por order_id unico)
      await conn.execute(
        'INSERT INTO ordenes (order_id, user_id, total, estado, items) VALUES (?, ?, ?, ?, ?)',
        [orderId, String(userId), total, 'pendiente', JSON.stringify(items)]
      );

      await sqsClient.send(new SendMessageCommand({
        QueueUrl: QUEUE_URL,
        MessageBody: JSON.stringify({ orderId, userId: String(userId), items, total, createdAt })
      }));

      return resp(202, {
        message: 'Pedido recibido. Esta siendo procesado.',
        orderId,
        total,
        cantidadItems: items.length,
        estado: 'pendiente'
      });
    } finally {
      await conn.end();
    }
  } catch (error) {
    console.error('crear-orden error', error);
    return resp(500, { error: 'Error al crear orden', detalle: error.message });
  }
};

function resp(statusCode, body) {
  return { statusCode, headers: CORS, body: JSON.stringify(body) };
}
