# CleanMarket Fintech SpA — EFT ARY1102

Base de proyecto adaptada desde EP3 (FreshBox) para el caso CleanMarket.

## Estructura
- `microserviciosEKSBackend/`: 4 microservicios Node.js (CRUD productos) para EKS.
- `lambda/`: `procesar-carrito`, `crear-orden` (crea/consulta orden), `procesar-orden` (consumer SQS).
- `k8s/deployments.yaml`: namespace, deployments, services, ingress por metodo/ruta, HPA.
- `S3Frontend/`: frontend estatico para S3 (configurable por `js/config.js`).
- `init.sql`: script MySQL autocontenido e idempotente.
- `scripts/ecr-push.sh`: build/push a ECR parametrizable.

## Cambios EFT aplicados en codigo
- Branding FreshBox -> CleanMarket.
- `init.sql` crea BD/tablas (`productos`, `ordenes` con `order_id` unico, `clientes`) y seed de higiene/limpieza.
- Ordenes: se persisten como `pendiente` al crear y pasan a `procesado` por Lambda SQS (idempotente).
- Frontend: sesion persistente (`localStorage`), consulta estado de orden con polling, no muestra "procesado" sin confirmacion.
- Ingress K8s: reglas separadas por metodo para GET/POST/PUT/DELETE sobre `/api/products`.
- Seguridad base: sin credenciales DB hardcodeadas en app; CORS configurable por env.

## Pendiente (infra/CI/CD)
- Terraform (VPC /22, subredes, IGW/NAT/RT/SG, EKS, ECR, RDS Multi-AZ, DynamoDB, SQS/DLQ, API GW, S3, CloudWatch).
- GitHub Actions (validate/plan/build/push/deploy/smoke tests).
- Integracion API Gateway -> ALB/Lambdas y publicacion S3 automatizada.
- Smoke tests end-to-end y evidencias.
