# FreshBox SpA — Arquitectura Hibrida Serverless (EP3)

## Descripcion

Evolucion de FreshBox hacia modelo hibrido: EKS (4 pods CRUD productos) + Serverless (carrito + ordenes). Agrega carrito de compras y procesamiento desacoplado de ordenes.

## Arquitectura EP3 (Hibrida: EKS + Serverless)

| Capa | Componente | Servicio AWS |
|------|-----------|--------------|
| Frontend | Sitio estatico | S3 Static Website |
| API | Fachada unica | API Gateway REST |
| Contenedores | CRUD Productos (4 pods) | EKS → RDS MySQL |
| Serverless | Carrito | Lambda Cart → DynamoDB |
| Serverless | Crear orden | Lambda Create-Order → SQS |
| Serverless | Procesar orden | Lambda Process-Order → MySQL |
| Mensajeria | Cola ordenes | SQS + DLQ |
| BD NoSQL | Carrito temporal | DynamoDB (TTL 24h) |
| BD Relacional | Productos + ordenes | RDS MySQL Multi-AZ |

## Estructura

```
desarrolloappEP3/
├── README.md
├── init.sql                        (schema: productos + ordenes)
├── microserviciosEKSBackend/
│   ├── get-products/  (Dockerfile, index.js, package.json)
│   ├── create-product/
│   ├── update-product/
│   └── delete-product/
├── S3Frontend/                     (HTML/CSS/JS para S3 con carrito + ordenes)
│   ├── index.html
│   ├── css/styles.css
│   └── js/app.js
├── lambda/
│   ├── procesar-carrito/           (DynamoDB)
│   │   ├── index.js
│   │   └── package.json
│   ├── crear-orden/                (DynamoDB + SQS)
│   │   ├── index.js
│   │   └── package.json
│   └── procesar-orden/             (SQS → MySQL)
│       ├── index.js
│       └── package.json
├── k8s/
│   └── deployments.yaml            (4 pods + services + ingress + HPA)
└── scripts/
    ├── ecr-push.sh
    └── guia-docente-ep3.md
```

## Variables de Entorno

| Variable | Valor |
|----------|-------|
| DB_HOST | (RDS endpoint) |
| DB_USER | alumno |
| DB_PASS | alumno123 |
| DB_NAME | freshbox |
| TABLE_NAME | carrito-freshbox |
| QUEUE_URL | (SQS URL) |

## Nota

- El desarrollo es **autocontenido**: incluye microservicios EKS, frontend S3, Lambdas, manifiestos K8s y scripts
- Frontend va en S3 (no en pod EKS)
- Se agregan 3 Lambdas (carrito + ordenes)
- DynamoDB, SQS, API Gateway se configuran en consola AWS

---

2026 - Disenador: Ignacio A. Pastenet M.
