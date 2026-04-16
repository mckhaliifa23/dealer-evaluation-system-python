#!/bin/bash

# IBM Cloud Code Engine Deployment Script
# Product-Dealer Evaluation System

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Product-Dealer Evaluation System${NC}"
echo -e "${GREEN}IBM Cloud Code Engine Deployment${NC}"
echo -e "${GREEN}========================================${NC}\n"

# Check if IBM Cloud CLI is installed
if ! command -v ibmcloud &> /dev/null; then
    echo -e "${RED}Error: IBM Cloud CLI is not installed${NC}"
    echo "Please install it from: https://cloud.ibm.com/docs/cli"
    exit 1
fi

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo -e "${RED}Error: Docker is not installed${NC}"
    exit 1
fi

# Configuration variables
PROJECT_NAME="dealer-eval-project"
REGISTRY_NAMESPACE="${REGISTRY_NAMESPACE:-}"
RESOURCE_GROUP="${RESOURCE_GROUP:-}"
REGION="${REGION:-us-south}"

echo -e "${YELLOW}Configuration:${NC}"
echo "Project: $PROJECT_NAME"
echo "Region: $REGION"

# Prompt for namespace if not set
if [ -z "$REGISTRY_NAMESPACE" ]; then
    echo -e "\n${YELLOW}Available Container Registry namespaces:${NC}"
    ibmcloud cr namespace-list
    echo ""
    read -p "Enter your container registry namespace: " REGISTRY_NAMESPACE
fi

# Set the registry URL
REGISTRY_URL="$REGISTRY_URL"
if [ -z "$REGISTRY_URL" ]; then
    # Get the registry based on region
    case $REGION in
        us-south)
            REGISTRY_URL="us.icr.io"
            ;;
        us-east)
            REGISTRY_URL="us.icr.io"
            ;;
        eu-gb)
            REGISTRY_URL="uk.icr.io"
            ;;
        eu-de)
            REGISTRY_URL="de.icr.io"
            ;;
        *)
            REGISTRY_URL="us.icr.io"
            ;;
    esac
fi

FULL_REGISTRY="$REGISTRY_URL/$REGISTRY_NAMESPACE"

echo "Registry: $FULL_REGISTRY\n"

# Login to IBM Cloud
echo -e "${YELLOW}Step 1: Logging into IBM Cloud...${NC}"
ibmcloud login --no-region
ibmcloud target -g "$RESOURCE_GROUP" -r "$REGION"

# Create or select Code Engine project
echo -e "\n${YELLOW}Step 2: Setting up Code Engine project...${NC}"
if ibmcloud ce project get --name "$PROJECT_NAME" &> /dev/null; then
    echo "Project $PROJECT_NAME already exists"
    ibmcloud ce project select --name "$PROJECT_NAME"
else
    echo "Creating project: $PROJECT_NAME"
    ibmcloud ce project create --name "$PROJECT_NAME"
    ibmcloud ce project select --name "$PROJECT_NAME"
fi

# Build and deploy Product Service
echo -e "\n${YELLOW}Step 3: Building and deploying Product Service...${NC}"
cd product-service
docker build -t "$FULL_REGISTRY/product-service:v1" .
docker push "$FULL_REGISTRY/product-service:v1"

ibmcloud ce application create \
  --name product-service \
  --image "$FULL_REGISTRY/product-service:v1" \
  --port 8080 \
  --min-scale 1 \
  --max-scale 3 \
  --cpu 1 \
  --memory 512M \
  --env PORT=8080

# Get Product Service URL
PRODUCT_URL=$(ibmcloud ce application get --name product-service --output json | jq -r '.status.url')
echo -e "${GREEN}Product Service deployed at: $PRODUCT_URL${NC}"
cd ..

# Build and deploy Dealer Service
echo -e "\n${YELLOW}Step 4: Building and deploying Dealer Service...${NC}"
cd dealer-service
docker build -t "$FULL_REGISTRY/dealer-service:v1" .
docker push "$FULL_REGISTRY/dealer-service:v1"

ibmcloud ce application create \
  --name dealer-service \
  --image "$FULL_REGISTRY/dealer-service:v1" \
  --port 8080 \
  --min-scale 1 \
  --max-scale 3 \
  --cpu 1 \
  --memory 512M \
  --env PORT=8080

# Get Dealer Service URL
DEALER_URL=$(ibmcloud ce application get --name dealer-service --output json | jq -r '.status.url')
echo -e "${GREEN}Dealer Service deployed at: $DEALER_URL${NC}"
cd ..

# Update frontend with service URLs
echo -e "\n${YELLOW}Step 5: Updating Frontend configuration...${NC}"
sed -i.bak "s|PRODUCT_SERVICE_URL_PLACEHOLDER|$PRODUCT_URL|g" frontend/index.html
sed -i.bak "s|DEALER_SERVICE_URL_PLACEHOLDER|$DEALER_URL|g" frontend/index.html
rm frontend/index.html.bak

echo -e "${GREEN}Frontend configured with service URLs${NC}"

# Build and deploy Frontend
echo -e "\n${YELLOW}Step 6: Building and deploying Frontend...${NC}"
cd frontend
docker build -t "$FULL_REGISTRY/frontend:v1" .
docker push "$FULL_REGISTRY/frontend:v1"

ibmcloud ce application create \
  --name frontend \
  --image "$FULL_REGISTRY/frontend:v1" \
  --port 8080 \
  --min-scale 1 \
  --max-scale 3 \
  --cpu 0.5 \
  --memory 256M

# Get Frontend URL
FRONTEND_URL=$(ibmcloud ce application get --name frontend --output json | jq -r '.status.url')
echo -e "${GREEN}Frontend deployed at: $FRONTEND_URL${NC}"
cd ..

# Verification
echo -e "\n${YELLOW}Step 7: Verifying deployment...${NC}"
sleep 10

echo "Checking Product Service health..."
if curl -s -f "$PRODUCT_URL/health" > /dev/null; then
    echo -e "${GREEN}✓ Product Service is healthy${NC}"
else
    echo -e "${RED}✗ Product Service health check failed${NC}"
fi

echo "Checking Dealer Service health..."
if curl -s -f "$DEALER_URL/health" > /dev/null; then
    echo -e "${GREEN}✓ Dealer Service is healthy${NC}"
else
    echo -e "${RED}✗ Dealer Service health check failed${NC}"
fi

echo "Checking Frontend..."
if curl -s -f "$FRONTEND_URL" > /dev/null; then
    echo -e "${GREEN}✓ Frontend is accessible${NC}"
else
    echo -e "${RED}✗ Frontend health check failed${NC}"
fi

# Summary
echo -e "\n${GREEN}========================================${NC}"
echo -e "${GREEN}Deployment Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo -e "\n${YELLOW}Service URLs:${NC}"
echo "Frontend:        $FRONTEND_URL"
echo "Product Service: $PRODUCT_URL"
echo "Dealer Service:  $DEALER_URL"
echo -e "\n${YELLOW}Next Steps:${NC}"
echo "1. Visit the frontend URL in your browser"
echo "2. Select a product and compare dealer prices"
echo "3. Monitor logs with: ibmcloud ce application logs --name <service-name> --follow"
echo "4. Scale services with: ibmcloud ce application update --name <service-name> --min-scale 2 --max-scale 10"
echo -e "\n${YELLOW}To clean up:${NC}"
echo "ibmcloud ce application delete --name frontend"
echo "ibmcloud ce application delete --name product-service"
echo "ibmcloud ce application delete --name dealer-service"
echo "ibmcloud ce project delete --name $PROJECT_NAME"
