# Guia Docente — Implementacion EP3 (FreshBox SpA - Serverless Hibrido)

## Referencia para el docente — NO entregar al estudiante

| Campo | Valor |
|-------|-------|
| Caso | FreshBox SpA - Arquitectura Hibrida Serverless |
| EKS | 4 pods (GET, POST, PUT, DELETE) namespace freshbox |
| Lambdas | 3 (Cart, Create-Order, Process-Order) |
| DynamoDB | carrito-freshbox (TTL 24h) |
| SQS | ordenes-freshbox + DLQ |
| S3 | freshbox-frontend-<ACCOUNT_ID> |
| API GW | freshbox-api (8 rutas) |

---

## Pasos esperados

1. Agregar tabla ordenes a RDS MySQL (init.sql EP3)
2. Crear tabla DynamoDB: carrito-freshbox (PK=userId, SK=productId, TTL=expiresAt)
3. Crear cola SQS: ordenes-freshbox + DLQ (maxReceives: 3)
4. Crear VPC Endpoint Gateway para DynamoDB
5. Crear Lambda freshbox-procesar-carrito (DynamoDB access)
6. Crear Lambda freshbox-crear-orden (DynamoDB + SQS access)
7. Crear Lambda freshbox-procesar-orden (VPC + SQS trigger + MySQL)
8. Crear bucket S3: freshbox-frontend (Static Website Hosting)
9. Subir frontend (HTML/CSS/JS) a S3
10. Crear API Gateway REST: freshbox-api
    - /api/products (GET, POST, PUT, DELETE) → HTTP → ALB/EKS
    - /api/cart (GET, POST, DELETE) → Lambda Cart
    - /api/orders (POST) → Lambda Create-Order
11. Deploy API Gateway (stage: prod)
12. Actualizar frontend con API Gateway URL y re-subir a S3
13. Actualizar EKS: remover pod frontend (ahora en S3)
14. Validar flujo completo end-to-end

## Criterios de evaluacion

| Aspecto | Verificar |
|---------|-----------|
| S3 Static Website | Frontend accesible, branding FreshBox |
| DynamoDB | Tabla carrito-freshbox con TTL activo |
| SQS | Cola ordenes-freshbox con DLQ |
| VPC Endpoint | DynamoDB accesible sin internet |
| Lambda Cart | CRUD carrito funcional (POST, GET, DELETE) |
| Lambda Create-Order | Publica en SQS, responde "pedido recibido" |
| Lambda Process-Order | Trigger SQS, guarda en MySQL, limpia carrito |
| API Gateway | 8 rutas, CORS, integraciones correctas |
| EKS | 4 pods CRUD productos funcionales |
| Flujo end-to-end | Productos + carrito + orden + confirmacion |
| Desacoplamiento | SQS entre Create-Order y Process-Order |
| Seguridad | IAM roles, SG, VPC Endpoint, cifrado |

---

2026 - Disenador: Ignacio A. Pastenet M.
