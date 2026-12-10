#!/bin/bash
# CleanMarket - Build y Push imagenes a ECR (EFT)
set -euo pipefail

REGION="${AWS_REGION:-us-east-1}"
ACCOUNT_ID="${AWS_ACCOUNT_ID:-$(aws sts get-caller-identity --query Account --output text)}"
TAG="${IMAGE_TAG:-latest}"
PLATFORM="${IMAGE_PLATFORM:-linux/amd64}"
PREFIX="${ECR_PREFIX:-cleanmarket}"

aws ecr get-login-password --region "$REGION" | docker login --username AWS --password-stdin "$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com"

REPOS=("${PREFIX}-get-products" "${PREFIX}-create-product" "${PREFIX}-update-product" "${PREFIX}-delete-product")
for REPO in "${REPOS[@]}"; do
  aws ecr create-repository --repository-name "$REPO" --region "$REGION" >/dev/null 2>&1 || true
done

docker build --platform "$PLATFORM" -t "${PREFIX}-get-products" ./microserviciosEKSBackend/get-products
docker build --platform "$PLATFORM" -t "${PREFIX}-create-product" ./microserviciosEKSBackend/create-product
docker build --platform "$PLATFORM" -t "${PREFIX}-update-product" ./microserviciosEKSBackend/update-product
docker build --platform "$PLATFORM" -t "${PREFIX}-delete-product" ./microserviciosEKSBackend/delete-product

for REPO in "${REPOS[@]}"; do
  docker tag "$REPO" "$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/$REPO:$TAG"
  docker push "$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/$REPO:$TAG"
  if [ "$TAG" != "latest" ]; then
    docker tag "$REPO" "$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/$REPO:latest"
    docker push "$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/$REPO:latest"
  fi
done

echo "=== Push CleanMarket completado (tag=$TAG, platform=$PLATFORM) ==="
