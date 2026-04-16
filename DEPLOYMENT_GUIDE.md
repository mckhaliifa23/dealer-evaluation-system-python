# Quick Start Deployment Guide

## IBM Cloud Code Engine Deployment

### Option 1: Automated Deployment (Recommended)

1. **Install Prerequisites**
   ```bash
   # IBM Cloud CLI
   # macOS
   curl -fsSL https://clis.cloud.ibm.com/install/osx | sh

   # Linux
   curl -fsSL https://clis.cloud.ibm.com/install/linux | sh

   # Docker
   # Install from https://www.docker.com/products/docker-desktop
   ```

2. **Log into IBM Cloud**
   ```bash
   ibmcloud login
   ```

3. **Run the Deployment Script**
   ```bash
   export REGISTRY_NAMESPACE="your-namespace"
   export RESOURCE_GROUP="default"
   export REGION="us-south"

   ./deploy.sh
   ```

### Option 2: Manual Deployment

#### Step 1: Setup IBM Cloud Container Registry

```bash
# Login to IBM Cloud
ibmcloud login

# Target your resource group and region
ibmcloud target -g default -r us-south

# Create or get your container registry namespace
ibmcloud cr namespace-add
# Note your namespace (e.g., "my-namespace")

# Login to container registry
ibmcloud cr login
```

#### Step 2: Deploy Product Service

```bash
cd product-service

# Build the image
docker build -t us.icr.io/your-namespace/product-service:v1 .

# Push to registry
docker push us.icr.io/your-namespace/product-service:v1

# Create Code Engine project
ibmcloud ce project create --name dealer-eval-project
ibmcloud ce project select --name dealer-eval-project

# Deploy application
ibmcloud ce application create \
  --name product-service \
  --image us.icr.io/your-namespace/product-service:v1 \
  --port 8080 \
  --min-scale 1 \
  --max-scale 3

# Get URL
ibmcloud ce application get --name product-service
```

#### Step 3: Deploy Dealer Service

```bash
cd dealer-service

# Build and push
docker build -t us.icr.io/your-namespace/dealer-service:v1 .
docker push us.icr.io/your-namespace/dealer-service:v1

# Deploy
ibmcloud ce application create \
  --name dealer-service \
  --image us.icr.io/your-namespace/dealer-service:v1 \
  --port 8080 \
  --min-scale 1 \
  --max-scale 3

# Get URL
ibmcloud ce application get --name dealer-service
```

#### Step 4: Deploy Frontend

```bash
# Edit frontend/index.html and replace placeholders:
# PRODUCT_SERVICE_URL_PLACEHOLDER with actual product service URL
# DEALER_SERVICE_URL_PLACEHOLDER with actual dealer service URL

cd frontend

# Build and push
docker build -t us.icr.io/your-namespace/frontend:v1 .
docker push us.icr.io/your-namespace/frontend:v1

# Deploy
ibmcloud ce application create \
  --name frontend \
  --image us.icr.io/your-namespace/frontend:v1 \
  --port 8080 \
  --min-scale 1 \
  --max-scale 3

# Get URL
ibmcloud ce application get --name frontend
```

## Verifying Deployment

### Check Application Health

```bash
# Product Service
curl https://product-service.xxx.codeengine.appdomain.cloud/health

# Dealer Service
curl https://dealer-service.xxx.codeengine.appdomain.cloud/health

# Frontend
curl https://frontend.xxx.codeengine.appdomain.cloud
```

### Check Logs

```bash
# Product Service logs
ibmcloud ce application logs --name product-service --follow

# Dealer Service logs
ibmcloud ce application logs --name dealer-service --follow

# Frontend logs
ibmcloud ce application logs --name frontend --follow
```

## Testing the Application

1. **Visit the frontend URL** in your browser
2. **Select a product** from the dropdown
3. **Click "Compare Dealer Prices"** to see dealer pricing
4. **Switch to "All Dealers" view** to see complete price comparison

## Common Issues

### Issue: CORS Errors

**Solution**: Both services include CORS headers. If you still see errors:

```bash
# Check service logs for errors
ibmcloud ce application logs --name product-service
ibmcloud ce application logs --name dealer-service

# Verify CORS is enabled in the service responses
curl -H "Origin: http://example.com" \
  -H "Access-Control-Request-Method: GET" \
  -X OPTIONS \
  https://product-service.xxx/api/products
```

### Issue: Service Not Responding

**Solution**: Check service status and scale up:

```bash
# Check service status
ibmcloud ce application list

# Get service details
ibmcloud ce application get --name product-service

# Scale up if needed
ibmcloud ce application update \
  --name product-service \
  --min-scale 2 \
  --max-scale 10
```

### Issue: Memory/CPU Limits

**Solution**: Increase resources:

```bash
# Increase memory
ibmcloud ce application update \
  --name product-service \
  --memory 1G

# Increase CPU
ibmcloud ce application update \
  --name product-service \
  --cpu 2
```

## Scaling Configuration

### Auto-Scaling Settings

```bash
# Update scaling for high traffic
ibmcloud ce application update \
  --name product-service \
  --min-scale 2 \
  --max-scale 10

# Set scaling based on CPU (advanced)
ibmcloud ce application update \
  --name product-service \
  --min-scale 1 \
  --max-scale 10 \
  --concurrency 100 \
  --concurrency-target 80
```

## Updating Deployed Services

```bash
# Make code changes, then rebuild and push
cd product-service
docker build -t us.icr.io/your-namespace/product-service:v2 .
docker push us.icr.io/your-namespace/product-service:v2

# Update the application
ibmcloud ce application update \
  --name product-service \
  --image us.icr.io/your-namespace/product-service:v2
```

## Cost Optimization

1. **Set min-scale to 0** for development environments:
   ```bash
   ibmcloud ce application update --name product-service --min-scale 0
   ```

2. **Use appropriate resource limits**:
   ```bash
   # Lower resources for frontend (serves static files)
   ibmcloud ce application update \
     --name frontend \
     --cpu 0.25 \
     --memory 128M
   ```

## Cleanup

```bash
# Delete all applications
ibmcloud ce application delete --name frontend
ibmcloud ce application delete --name product-service
ibmcloud ce application delete --name dealer-service

# Delete the project
ibmcloud ce project delete --name dealer-eval-project

# Delete container images (optional)
ibmcloud cr image-rm us.icr.io/your-namespace/product-service:v1
ibmcloud cr image-rm us.icr.io/your-namespace/dealer-service:v1
ibmcloud cr image-rm us.icr.io/your-namespace/frontend:v1
```

## Next Steps

After successful deployment:

1. **Set up custom domain** (optional)
2. **Configure monitoring** with IBM Cloud Monitoring
3. **Set up alerts** for service health
4. **Implement authentication** if needed
5. **Add production database** for persistent data
6. **Set up CI/CD pipeline** for automated deployments

## Support

- **IBM Cloud Code Engine Docs**: https://cloud.ibm.com/docs/codeengine
- **IBM Container Registry**: https://cloud.ibm.com/docs/ContainerRegistry
- **GitHub Issues**: Report bugs in the repository
