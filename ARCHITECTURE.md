# Application Architecture

## System Overview

The Product-Dealer Evaluation System is a microservices application deployed on IBM Cloud Code Engine. It consists of three independent services that communicate via REST APIs.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              IBM Cloud Code Engine                          │
│                                                                             │
│  ┌─────────────┐         ┌──────────────┐         ┌─────────────┐         │
│  │  Frontend   │         │   Product    │         │   Dealer    │         │
│  │  Service    │◄───────►│   Service    │         │   Service   │         │
│  │  (Nginx)    │         │  (Flask)     │         │  (Express)  │         │
│  │   Port 8080 │         │   Port 8080  │         │   Port 8080 │         │
│  └─────────────┘         └──────────────┘         └─────────────┘         │
│        │                        │                        │                │
│        │                        │                        │                │
│        └────────────────────────┴────────────────────────┘                │
│                              Public Internet                                │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Service Details

### Frontend Service
- **Technology**: Static HTML/CSS/JavaScript served by Nginx
- **Port**: 8080
- **Container Image**: nginx:alpine
- **Resources**: 256M RAM, 0.25 CPU (default)
- **Scaling**: 1-3 instances
- **Exposure**: Public URL

**Responsibilities**:
- Serve the user interface
- Make API calls to backend services
- Display product and dealer information
- Handle user interactions

**API Calls Made**:
1. `GET /api/products` - Load products for dropdown
2. `GET /api/dealers/product/{id}` - Get dealer pricing for selected product
3. `GET /api/dealers/all-products` - Get all dealer pricing

### Product Service
- **Technology**: Python with Flask
- **Port**: 8080
- **Container Image**: python:3.11-slim
- **Resources**: 512M RAM, 1 CPU (default)
- **Scaling**: 1-3 instances
- **Exposure**: Public URL (with CORS)

**Endpoints**:
- `GET /health` - Health check
- `GET /api/products` - Get all products (dropdown preloading)
- `GET /api/products/{id}` - Get product details

**Data Model**:
```python
{
    "id": "laptop",
    "name": "Business Laptop Pro",
    "category": "Electronics",
    "description": "High-performance laptop for business professionals",
    "specifications": {...},
    "base_price": 1299.99
}
```

### Dealer Service
- **Technology**: Node.js with Express
- **Port**: 8080
- **Container Image**: node:18-alpine
- **Resources**: 512M RAM, 1 CPU (default)
- **Scaling**: 1-3 instances
- **Exposure**: Public URL (with CORS)

**Endpoints**:
- `GET /health` - Health check
- `GET /api/dealers` - Get all dealers
- `GET /api/dealers/product/{productId}` - Get pricing for specific product
- `GET /api/dealers/all-products` - Get all dealer pricing

**Data Model**:
```javascript
{
    "id": "tech-supply-plus",
    "name": "Tech Supply Plus",
    "location": "New York, NY",
    "rating": 4.5,
    "specialties": ["Electronics", "Office Equipment"],
    "shipping": {...},
    "pricing": {
        "laptop": {
            "price": 1249.99,
            "stock": 15,
            "discount_percentage": 4
        }
    }
}
```

## Data Flow

### 1. Application Initialization

```
User Browser → Frontend Service
                ↓
        GET /api/products (Product Service)
                ↓
        Return products list
                ↓
        Populate dropdown in UI
```

### 2. Product Selection and Price Comparison

```
User selects product
        ↓
User clicks "Compare Dealer Prices"
        ↓
Frontend Service → GET /api/dealers/product/{id} (Dealer Service)
                        ↓
                Return dealer pricing
                        ↓
                Display sorted by price
```

### 3. All Dealers View

```
User clicks "All Dealers" button
        ↓
Frontend Service → GET /api/dealers/all-products (Dealer Service)
                        ↓
                Return all pricing data
                        ↓
                Display grid of all dealers
```

## Security Considerations

### CORS Configuration
Both backend services include CORS headers to allow cross-origin requests from the frontend:

```python
# Flask-CORS configuration
CORS(app, resources={
    r"/*": {
        "origins": "*",
        "methods": ["GET", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"]
    }
})
```

### Production Recommendations

1. **Restrict CORS origins**: Replace `"*"` with specific frontend domain
2. **Add authentication**: Implement API keys or OAuth
3. **Enable HTTPS**: Use TLS/SSL for all communications
4. **Rate limiting**: Add rate limiting to prevent abuse
5. **Input validation**: Validate all user inputs
6. **Secrets management**: Use IBM Cloud Secrets Manager for sensitive data

## Scaling Strategy

### Horizontal Scaling
- Each service can scale independently based on load
- Code Engine automatically scales based on incoming requests
- Configure min/max instances per service

### Resource Allocation

| Service   | Min Scale | Max Scale | CPU  | Memory |
|-----------|-----------|-----------|------|--------|
| Frontend  | 1         | 3         | 0.25 | 256M   |
| Product   | 1         | 3         | 1    | 512M   |
| Dealer    | 1         | 3         | 1    | 512M   |

## Monitoring and Observability

### Health Checks
Each service includes a `/health` endpoint:

```bash
# Product Service
GET /health
Response: {"status": "healthy", "service": "product-details-service", "version": "1.0.0"}

# Dealer Service
GET /health
Response: {"status": "healthy", "service": "dealer-pricing-service", "version": "1.0.0"}
```

### Logging
Access application logs via IBM Cloud CLI:

```bash
ibmcloud ce application logs --name <service-name> --follow
```

### Metrics Integration
Integrate with IBM Cloud Monitoring for:
- Request/response times
- Error rates
- CPU/memory usage
- Request counts

## Future Enhancements

1. **Database Integration**: Replace in-memory data with PostgreSQL
2. **Caching**: Add Redis caching for improved performance
3. **Authentication**: Implement user authentication and authorization
4. **Search**: Add advanced search and filtering capabilities
5. **Notifications**: Implement price drop notifications
6. **Analytics**: Add usage analytics and reporting
7. **Internationalization**: Support multiple languages and currencies
