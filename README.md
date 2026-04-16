# Integrated Product-Dealer Evaluation System

A microservices-based application for comparing product prices across multiple dealers, deployed on IBM Cloud Code Engine.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend Service                        │
│              (Static HTML/JavaScript)                       │
└─────────────────┬───────────────────────┬─────────────────┘
                  │                       │
                  │                       │
        ┌─────────▼─────────┐   ┌────────▼────────┐
        │ Product Service   │   │ Dealer Service  │
        │   (Python/Flask)  │   │  (Node/Express) │
        │   Port: 8080      │   │   Port: 8080    │
        └───────────────────┘   └─────────────────┘
```

## Services

### 1. Product Details Service (Python/Flask)
- **Port**: 8080
- **Endpoints**:
  - `GET /health` - Health check
  - `GET /api/products` - Get all products for dropdown
  - `GET /api/products/{id}` - Get product details

### 2. Dealer Pricing Service (Node.js/Express)
- **Port**: 8080
- **Endpoints**:
  - `GET /health` - Health check
  - `GET /api/dealers` - Get all dealers
  - `GET /api/dealers/product/{productId}` - Get pricing for specific product
  - `GET /api/dealers/all-products` - Get all dealer pricing

### 3. Frontend Service
- **Port**: 8080
- **Technology**: Static HTML with vanilla JavaScript

## Local Development

### Prerequisites
- Docker
- Node.js 18+ (for local dealer service testing)
- Python 3.11+ (for local product service testing)

### Running Product Service Locally

```bash
cd product-service
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Service runs at: `http://localhost:8080`

### Running Dealer Service Locally

```bash
cd dealer-service
npm install
npm start
```

Service runs at: `http://localhost:8080`

### Running Frontend Locally

1. Edit `frontend/index.html` and replace the placeholder URLs:
   ```javascript
   const API_CONFIG = {
       PRODUCT_SERVICE_URL: 'http://localhost:8080',
       DEALER_SERVICE_URL: 'http://localhost:8080'
   };
   ```

2. Serve with any static file server or open directly in browser

## IBM Cloud Code Engine Deployment

### Prerequisites
- IBM Cloud CLI (`ibmcloud`)
- Docker CLI
- IBM Cloud account with Code Engine access

### Step 1: Log in to IBM Cloud

```bash
ibmcloud login
ibmcloud target -g <your-resource-group>
ibmcloud region us-south
```

### Step 2: Create a Code Engine Project

```bash
ibmcloud ce project create --name dealer-eval-project
ibmcloud ce project select --name dealer-eval-project
```

### Step 3: Deploy Product Service

```bash
cd product-service

# Build and push to IBM Container Registry
ibmcloud cr namespace-list
# Note your registry namespace (e.g., us.icr.io/your-namespace)

docker build -t us.icr.io/your-namespace/product-service:v1 .
docker push us.icr.io/your-namespace/product-service:v1

# Deploy to Code Engine
ibmcloud ce application create \
  --name product-service \
  --image us.icr.io/your-namespace/product-service:v1 \
  --port 8080 \
  --min-scale 1 \
  --max-scale 3 \
  --cpu 1 \
  --memory 512M

# Get the service URL
PRODUCT_URL=$(ibmcloud ce application get --name product-service --output json | jq -r '.status.url')
echo "Product Service URL: $PRODUCT_URL"
```

### Step 4: Deploy Dealer Service

```bash
cd dealer-service

# Build and push
docker build -t us.icr.io/your-namespace/dealer-service:v1 .
docker push us.icr.io/your-namespace/dealer-service:v1

# Deploy to Code Engine
ibmcloud ce application create \
  --name dealer-service \
  --image us.icr.io/your-namespace/dealer-service:v1 \
  --port 8080 \
  --min-scale 1 \
  --max-scale 3 \
  --cpu 1 \
  --memory 512M

# Get the service URL
DEALER_URL=$(ibmcloud ce application get --name dealer-service --output json | jq -r '.status.url')
echo "Dealer Service URL: $DEALER_URL"
```

### Step 5: Deploy Frontend

1. **Update the frontend with service URLs:**

Edit `frontend/index.html` and replace the placeholders:

```javascript
const API_CONFIG = {
    PRODUCT_SERVICE_URL: 'https://product-service.abc123.us-south.codeengine.appdomain.cloud',
    DEALER_SERVICE_URL: 'https://dealer-service.def456.us-south.codeengine.appdomain.cloud'
};
```

2. **Build and deploy the frontend:**

```bash
cd frontend

# Build and push
docker build -t us.icr.io/your-namespace/frontend:v1 .
docker push us.icr.io/your-namespace/frontend:v1

# Deploy to Code Engine
ibmcloud ce application create \
  --name frontend \
  --image us.icr.io/your-namespace/frontend:v1 \
  --port 8080 \
  --min-scale 1 \
  --max-scale 3 \
  --cpu 0.5 \
  --memory 256M

# Get the frontend URL
FRONTEND_URL=$(ibmcloud ce application get --name frontend --output json | jq -r '.status.url')
echo "Frontend URL: $FRONTEND_URL"
```

### Step 6: Verify Deployment

```bash
# Check application status
ibmcloud ce application list

# View logs
ibmcloud ce application logs --name product-service --follow
ibmcloud ce application logs --name dealer-service --follow
ibmcloud ce application logs --name frontend --follow

# Test endpoints
curl https://product-service.xxx.codeengine.appdomain.cloud/health
curl https://dealer-service.xxx.codeengine.appdomain.cloud/health
```

## Application Logic

### 1. Dropdown Preloading (Product Service)

**Endpoint**: `GET /api/products`

The frontend calls this endpoint on page load to populate the product selection dropdown:

```javascript
async function loadProducts() {
    const response = await fetch(`${PRODUCT_SERVICE_URL}/api/products`);
    const data = await response.json();

    // Returns: {
    //   success: true,
    //   count: 5,
    //   products: [
    //     { id: "laptop", name: "Business Laptop Pro", category: "Electronics" },
    //     ...
    //   ]
    // }

    // Populate dropdown with products
}
```

### 2. Dealer Listing Based on Product Selection

**Endpoint**: `GET /api/dealers/product/{productId}`

When a user selects a product and clicks "Compare Dealer Prices":

```javascript
async function loadSelectedProductDealers() {
    const response = await fetch(`${DEALER_SERVICE_URL}/api/dealers/product/${currentProduct.id}`);
    const data = await response.json();

    // Returns: {
    //   success: true,
    //   productId: "laptop",
    //   count: 4,
    //   dealers: [
    //     {
    //       id: "tech-supply-plus",
    //       name: "Tech Supply Plus",
    //       location: "New York, NY",
    //       rating: 4.5,
    //       pricing: {
    //         original_price: 1249.99,
    //         discount_percentage: 4,
    //         discounted_price: 1199.99,
    //         stock: 15
    //       },
    //       shipping: { standard: 9.99, expedited: 24.99, free_threshold: 500 }
    //     },
    //     ...
    //   ]
    // }
}
```

### 3. Price Display Logic

**Individual Dealer View**:
- Shows original price, discount percentage, and final price
- Displays stock availability with color-coded indicators
- Shows shipping costs and free shipping threshold
- Highlights the best price option

**All Dealers View**:
**Endpoint**: `GET /api/dealers/all-products`

```javascript
async function loadAllDealers() {
    const response = await fetch(`${DEALER_SERVICE_URL}/api/dealers/all-products`);
    const data = await response.json();

    // Returns pricing for all products from all dealers
    // Displays in a grid format showing each dealer's complete catalog
}
```

## CORS Configuration

All services include CORS headers to allow cross-origin requests:

**Python (Flask-CORS)**:
```python
CORS(app, resources={
    r"/*": {
        "origins": "*",
        "methods": ["GET", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"]
    }
})
```

**Node.js (cors middleware)**:
```javascript
app.use(cors({
    origin: '*',
    methods: ['GET', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
```

## Troubleshooting

### Frontend Can't Connect to Services

1. **Check CORS**: Ensure services have CORS enabled
2. **Verify URLs**: Confirm the service URLs are correct in `index.html`
3. **Check Service Health**: Visit `/health` endpoints directly
4. **Review Logs**: Use `ibmcloud ce application logs --name <service-name>`

### Service Scaling Issues

```bash
# Update scaling configuration
ibmcloud ce application update \
  --name product-service \
  --min-scale 2 \
  --max-scale 10
```

### Memory Issues

```bash
# Increase memory allocation
ibmcloud ce application update \
  --name product-service \
  --memory 1G
```

## Clean Up

```bash
# Delete all applications
ibmcloud ce application delete --name product-service
ibmcloud ce application delete --name dealer-service
ibmcloud ce application delete --name frontend

# Delete the project
ibmcloud ce project delete --name dealer-eval-project
```

## License

MIT License - Feel free to use this project for learning and development.
