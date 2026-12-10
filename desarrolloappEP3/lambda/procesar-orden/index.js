// CleanMarket - Lambda procesar-orden (EFT)
// Consumer SQS: marca orden como procesada en MySQL y limpia solo items de la orden.
const mysql = require('mysql2/promise');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, BatchWriteCommand } = require('@aws-sdk/lib-dynamodb');

const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);
const TABLE_NAME = process.env.TABLE_NAME || 'cleanmarket-cart';
const DB_CFG = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASS,
  database: process.env.DB_NAME || 'cleanmarket',
  port: parseInt(process.env.DB_PORT || '3306', 10)
};

exports.handler = async (event) => {
  for (const record of event.Records || []) {
    let conn;
    try {
      const order = JSON.parse(record.body || '{}');
      if (!order.orderId || !order.userId || !Array.isArray(order.items)) {
        throw new Error('Mensaje de orden invalido');
      }
      conn = await mysql.createConnection(DB_CFG);

      // Idempotencia: solo procesa si esta pendiente. Si ya existe procesada, no duplica.
      const [result] = await conn.execute(
        "UPDATE ordenes SET estado='procesado', processed_at=NOW(), items=? , total=? WHERE order_id=? AND estado='pendiente'",
        [JSON.stringify(order.items), Number(order.total || 0), order.orderId]
      );

      if (result.affectedRows === 0) {
        const [rows] = await conn.execute('SELECT order_id, estado FROM ordenes WHERE order_id = ? LIMIT 1', [order.orderId]);
        if (rows.length === 0) {
          // Si no existe (caso excepcional), insertarla como procesada con order_id unico.
          await conn.execute(
            "INSERT INTO ordenes (order_id, user_id, total, estado, items, processed_at) VALUES (?, ?, ?, 'procesado', ?, NOW())",
            [order.orderId, String(order.userId), Number(order.total || 0), JSON.stringify(order.items)]
          );
        } else {
          console.log(`Orden ${order.orderId} ya estaba en estado ${rows[0].estado}; no se reprocesa.`);
        }
      }

      // Limpiar SOLO los productos incluidos en la orden (evita borrar items agregados despues).
      const keys = order.items
        .map(i => i.productId)
        .filter(Boolean)
        .map(productId => ({ DeleteRequest: { Key: { userId: String(order.userId), productId: String(productId) } } }));

      for (let i = 0; i < keys.length; i += 25) {
        await docClient.send(new BatchWriteCommand({ RequestItems: { [TABLE_NAME]: keys.slice(i, i + 25) } }));
      }

      console.log(`Orden ${order.orderId} procesada`);
    } catch (error) {
      console.error('Error procesando orden:', error.message);
      throw error; // permite retry SQS / DLQ
    } finally {
      if (conn) await conn.end();
    }
  }
  return { statusCode: 200, body: 'OK' };
};
