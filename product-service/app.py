"""
Product Details Microservice
Provides product information for the dealer evaluation system.
"""
from flask import Flask, jsonify
from flask_cors import CORS

app = Flask(__name__)
# Enable CORS for all routes - essential for frontend communication
CORS(app, resources={
    r"/*": {
        "origins": "*",
        "methods": ["GET", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"]
    }
})

# Sample product data - in production this would come from a database
PRODUCTS = {
    "laptop": {
        "id": "laptop",
        "name": "Business Laptop Pro",
        "category": "Electronics",
        "description": "High-performance laptop for business professionals",
        "specifications": {
            "processor": "Intel Core i7-12700H",
            "ram": "16GB DDR5",
            "storage": "512GB NVMe SSD",
            "display": "15.6\" FHD (1920x1080)",
            "graphics": "Intel Iris Xe"
        },
        "base_price": 1299.99
    },
    "printer": {
        "id": "printer",
        "name": "OfficeJet Pro Printer",
        "category": "Office Equipment",
        "description": "All-in-one wireless printer for office use",
        "specifications": {
            "type": "Inkjet All-in-One",
            "functions": "Print, Scan, Copy, Fax",
            "connectivity": "WiFi, USB, Ethernet",
            "speed": "Up to 22 ppm (black)",
            "resolution": "4800 x 1200 dpi"
        },
        "base_price": 249.99
    },
    "desk": {
        "id": "desk",
        "name": "Executive Office Desk",
        "category": "Furniture",
        "description": "Solid wood executive desk with cable management",
        "specifications": {
            "material": "Solid Oak with Walnut Finish",
            "dimensions": "72\" W x 36\" D x 30\" H",
            "features": ["Cable management", "Keyboard tray", "Drawer storage"],
            "assembly": "Partial assembly required"
        },
        "base_price": 899.99
    },
    "chair": {
        "id": "chair",
        "name": "Ergonomic Office Chair",
        "category": "Furniture",
        "description": "Adjustable ergonomic chair with lumbar support",
        "specifications": {
            "material": "Mesh and Metal Frame",
            "adjustments": ["Height", "Armrests", "Lumbar", "Tilt"],
            "weight_capacity": "300 lbs",
            "warranty": "5 years"
        },
        "base_price": 449.99
    },
    "monitor": {
        "id": "monitor",
        "name": "4K Ultra HD Monitor",
        "category": "Electronics",
        "description": "27-inch 4K monitor with color accuracy",
        "specifications": {
            "panel": "IPS",
            "resolution": "3840 x 2160 (4K)",
            "refresh_rate": "60Hz",
            "connectivity": "HDMI, DisplayPort, USB-C",
            "color_gamut": "99% sRGB"
        },
        "base_price": 549.99
    }
}

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint for Code Engine deployment."""
    return jsonify({
        "status": "healthy",
        "service": "product-details-service",
        "version": "1.0.0"
    }), 200

@app.route('/api/products', methods=['GET', 'OPTIONS'])
def get_all_products():
    """
    Get all products for dropdown preloading.
    Returns a list of products with id, name, and category.
    This is used to populate the product selection dropdown.
    """
    products_list = [
        {
            "id": prod_id,
            "name": prod_data["name"],
            "category": prod_data["category"]
        }
        for prod_id, prod_data in PRODUCTS.items()
    ]

    return jsonify({
        "success": True,
        "count": len(products_list),
        "products": products_list
    }), 200

@app.route('/api/products/<product_id>', methods=['GET', 'OPTIONS'])
def get_product_details(product_id):
    """
    Get detailed information for a specific product.
    Used when a product is selected to show full specifications.
    """
    if product_id not in PRODUCTS:
        return jsonify({
            "success": False,
            "error": "Product not found"
        }), 404

    product = PRODUCTS[product_id]
    return jsonify({
        "success": True,
        "product": product
    }), 200

@app.route('/', methods=['GET'])
def index():
    """Root endpoint with service information."""
    return jsonify({
        "service": "Product Details Microservice",
        "version": "1.0.0",
        "endpoints": {
            "products": "/api/products",
            "product_details": "/api/products/{id}",
            "health": "/health"
        }
    }), 200

if __name__ == '__main__':
    # Run on port 8080 for Code Engine compatibility
    app.run(host='0.0.0.0', port=8080, debug=True)
