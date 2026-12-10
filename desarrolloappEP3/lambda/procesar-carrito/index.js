// CleanMarket - Lambda procesar-carrito (EFT)
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, PutCommand, QueryCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.TABLE_NAME || 'cleanmarket-cart';
const CORS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
  'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

exports.handler = async (event) => {
  const method = event.httpMethod || event.requestContext?.http?.method;
  try {
    if (method === 'OPTIONS') return resp(200, { ok: true });

    if (method === 'POST') {
      const body = JSON.parse(event.body || '{}');
      const { userId, productId, nombre, cantidad } = body;
      const precio = Number(body.precio);
      const qty = Number(cantidad);
      if (!userId || !productId || !nombre || !Number.isFinite(precio) || precio < 0 || !Number.isFinite(qty) || qty <= 0) {
        return resp(400, { error: 'Campos invalidos: userId, productId, nombre, precio, cantidad' });
      }
      // Nota: en despliegue real el precio debe validarse contra catalogo (RDS/API interna).
      const expiresAt = Math.floor(Date.now() / 1000) + 86400;
      const item = {
        userId: String(userId),
        productId: String(productId),
        nombre: String(nombre).slice(0, 150),
        precio,
        cantidad: qty,
        addedAt: new Date().toISOString(),
        expiresAt
      };
      await docClient.send(new PutCommand({ TableName: TABLE_NAME, Item: item }));
      return resp(201, { message: 'Producto agregado al carrito', item });
    }

    if (method === 'GET') {
      const userId = event.queryStringParameters?.userId;
      if (!userId) return resp(400, { error: 'Parametro requerido: userId' });
      const result = await docClient.send(new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: 'userId = :uid',
        ExpressionAttributeValues: { ':uid': String(userId) }
      }));
      const items = result.Items || [];
      const total = items.reduce((sum, item) => sum + (Number(item.precio) * Number(item.cantidad)), 0);
      return resp(200, { userId, items, total, cantidadItems: items.length });
    }

    if (method === 'DELETE') {
      const userId = event.queryStringParameters?.userId;
      const productId = event.pathParameters?.productId;
      if (!userId || !productId) return resp(400, { error: 'Parametros requeridos: userId, productId' });
      await docClient.send(new DeleteCommand({ TableName: TABLE_NAME, Key: { userId: String(userId), productId: String(productId) } }));
      return resp(200, { message: 'Producto eliminado del carrito' });
    }

    return resp(405, { error: 'Metodo no permitido' });
  } catch (error) {
    console.error('procesar-carrito error', error);
    return resp(500, { error: 'Error interno', detalle: error.message });
  }
};

function resp(statusCode, body) {
  return { statusCode, headers: CORS, body: JSON.stringify(body) };
}
