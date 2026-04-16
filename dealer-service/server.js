/**
 * Dealer Pricing Microservice
 * Provides dealer pricing information for products in the evaluation system.
 */
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 8080;

// Enable CORS for all routes - essential for frontend communication
app.use(cors({
    origin: '*',
    methods: ['GET', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Sample dealer data - in production this would come from a database
// Each dealer has pricing information for different products
const DEALERS = [
    {
        id: "tech-supply-plus",
        name: "Tech Supply Plus",
        location: "New York, NY",
        rating: 4.5,
        specialties: ["Electronics", "Office Equipment"],
        shipping: {
            standard: 9.99,
            expedited: 24.99,
            free_threshold: 500
        },
        pricing: {
            "laptop": { price: 1249.99, stock: 15, discount_percentage: 4 },
            "printer": { price: 229.99, stock: 30, discount_percentage: 8 },
            "monitor": { price: 519.99, stock: 20, discount_percentage: 5 },
            "desk": { price: 849.99, stock: 5, discount_percentage: 6 },
            "chair": { price: 429.99, stock: 12, discount_percentage: 4 }
        }
    },
    {
        id: "office-pros",
        name: "Office Pros Inc.",
        location: "Chicago, IL",
        rating: 4.8,
        specialties: ["Furniture", "Office Equipment"],
        shipping: {
            standard: 14.99,
            expedited: 39.99,
            free_threshold: 750
        },
        pricing: {
            "laptop": { price: 1279.99, stock: 8, discount_percentage: 2 },
            "printer": { price: 239.99, stock: 25, discount_percentage: 4 },
            "monitor": { price: 539.99, stock: 15, discount_percentage: 2 },
            "desk": { price: 799.99, stock: 10, discount_percentage: 11 },
            "chair": { price: 399.99, stock: 18, discount_percentage: 11 }
        }
    },
    {
        id: "global-electronics",
        name: "Global Electronics",
        location: "Los Angeles, CA",
        rating: 4.2,
        specialties: ["Electronics"],
        shipping: {
            standard: 7.99,
            expedited: 19.99,
            free_threshold: 300
        },
        pricing: {
            "laptop": { price: 1219.99, stock: 22, discount_percentage: 6 },
            "printer": { price: 219.99, stock: 40, discount_percentage: 12 },
            "monitor": { price: 499.99, stock: 35, discount_percentage: 9 },
            "desk": { price: 929.99, stock: 0, discount_percentage: 0 },
            "chair": { price: 459.99, stock: 8, discount_percentage: 0 }
        }
    },
    {
        id: "budget-office-deals",
        name: "Budget Office Deals",
        location: "Houston, TX",
        rating: 4.0,
        specialties: ["Office Equipment", "Furniture"],
        shipping: {
            standard: 5.99,
            expedited: 15.99,
            free_threshold: 200
        },
        pricing: {
            "laptop": { price: 1269.99, stock: 12, discount_percentage: 2 },
            "printer": { price: 199.99, stock: 50, discount_percentage: 20 },
            "monitor": { price: 529.99, stock: 18, discount_percentage: 4 },
            "desk": { price: 819.99, stock: 7, discount_percentage: 9 },
            "chair": { price: 389.99, stock: 25, discount_percentage: 13 }
        }
    },
    {
        id: "premier-workspace",
        name: "Premier Workspace Solutions",
        location: "Seattle, WA",
        rating: 4.9,
        specialties: ["Furniture", "Electronics"],
        shipping: {
            standard: 19.99,
            expedited: 49.99,
            free_threshold: 1000
        },
        pricing: {
            "laptop": { price: 1299.99, stock: 6, discount_percentage: 0 },
            "printer": { price: 249.99, stock: 15, discount_percentage: 0 },
            "monitor": { price: 549.99, stock: 10, discount_percentage: 0 },
            "desk": { price: 899.99, stock: 3, discount_percentage: 0 },
            "chair": { price: 449.99, stock: 5, discount_percentage: 0 }
        }
    }
];

/**
 * Health check endpoint for Code Engine deployment
 */
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        service: 'dealer-pricing-service',
        version: '1.0.0'
    });
});

/**
 * Get all dealers
 * Returns basic dealer information for listing
 */
app.get('/api/dealers', (req, res) => {
    const dealersList = DEALERS.map(dealer => ({
        id: dealer.id,
        name: dealer.name,
        location: dealer.location,
        rating: dealer.rating,
        specialties: dealer.specialties
    }));

    res.json({
        success: true,
        count: dealersList.length,
        dealers: dealersList
    });
});

/**
 * Get pricing for a specific product from all dealers
 * This is the main endpoint for dealer listing based on product selection
 */
app.get('/api/dealers/product/:productId', (req, res) => {
    const productId = req.params.productId;

    // Filter dealers that have this product in stock
    const dealersWithProduct = DEALERS.filter(dealer =>
        dealer.pricing[productId] && dealer.pricing[productId].stock > 0
    ).map(dealer => {
        const productPricing = dealer.pricing[productId];
        const discountedPrice = productPricing.price * (1 - productPricing.discount_percentage / 100);

        return {
            id: dealer.id,
            name: dealer.name,
            location: dealer.location,
            rating: dealer.rating,
            specialties: dealer.specialties,
            pricing: {
                original_price: productPricing.price,
                discount_percentage: productPricing.discount_percentage,
                discounted_price: Math.round(discountedPrice * 100) / 100,
                stock: productPricing.stock
            },
            shipping: dealer.shipping
        };
    });

    // Sort by discounted price (lowest first)
    dealersWithProduct.sort((a, b) =>
        a.pricing.discounted_price - b.pricing.discounted_price
    );

    if (dealersWithProduct.length === 0) {
        return res.json({
            success: true,
            productId,
            message: 'No dealers currently have this product in stock',
            dealers: []
        });
    }

    res.json({
        success: true,
        productId,
        count: dealersWithProduct.length,
        dealers: dealersWithProduct
    });
});

/**
 * Get pricing from all dealers for all products
 * This supports the "All Dealers" view
 */
app.get('/api/dealers/all-products', (req, res) => {
    const allDealerPricing = DEALERS.map(dealer => {
        const productPrices = {};

        Object.keys(dealer.pricing).forEach(productId => {
            const pricing = dealer.pricing[productId];
            const discountedPrice = pricing.price * (1 - pricing.discount_percentage / 100);

            productPrices[productId] = {
                original_price: pricing.price,
                discount_percentage: pricing.discount_percentage,
                discounted_price: Math.round(discountedPrice * 100) / 100,
                stock: pricing.stock,
                in_stock: pricing.stock > 0
            };
        });

        return {
            id: dealer.id,
            name: dealer.name,
            location: dealer.location,
            rating: dealer.rating,
            shipping: dealer.shipping,
            products: productPrices
        };
    });

    res.json({
        success: true,
        count: allDealerPricing.length,
        dealers: allDealerPricing
    });
});

/**
 * Get detailed information about a specific dealer
 */
app.get('/api/dealers/:dealerId', (req, res) => {
    const dealerId = req.params.productId;
    const dealer = DEALERS.find(d => d.id === dealerId);

    if (!dealer) {
        return res.status(404).json({
            success: false,
            error: 'Dealer not found'
        });
    }

    res.json({
        success: true,
        dealer: dealer
    });
});

/**
 * Root endpoint with service information
 */
app.get('/', (req, res) => {
    res.json({
        service: 'Dealer Pricing Microservice',
        version: '1.0.0',
        endpoints: {
            dealers: '/api/dealers',
            product_pricing: '/api/dealers/product/:productId',
            all_products: '/api/dealers/all-products',
            dealer_details: '/api/dealers/:dealerId',
            health: '/health'
        }
    });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dealer Pricing Service running on port ${PORT}`);
    console.log(`Health check available at http://localhost:${PORT}/health`);
});
