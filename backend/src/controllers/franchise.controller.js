const FranchiseModel = require('../models/franchise.model');

class FranchiseController {
  // ==================== FRANCHISE PRODUCTS ENDPOINTS ====================

  // Get all products
  static async getProducts(req, res) {
    try {
      const { storeId } = req.params;
      const { search, page, limit } = req.query;

      const result = await FranchiseModel.getProducts(storeId, { search, page, limit });

      res.json({
        success: true,
        data: result.data,
        count: result.data.length,
        pagination: result.pagination
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // Get product by ID
  static async getProductById(req, res) {
    try {
      const { storeId } = req.params;
      const { productId } = req.params;

      const product = await FranchiseModel.getProductById(productId, storeId);

      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Product not found'
        });
      }

      res.json({
        success: true,
        data: product
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // Create product
  static async createProduct(req, res) {
    try {
      console.log('===== createProduct called =====');
      console.log('req.params:', req.params);
      console.log('req.body:', req.body);
      
      const { storeId } = req.params;
      const { productName, price } = req.body;

      console.log('Extracted - storeId:', storeId);
      console.log('Extracted - productName:', productName);
      console.log('Extracted - price:', price);

      if (!productName || price === undefined) {
        return res.status(400).json({
          success: false,
          message: 'Product name and price are required'
        });
      }

      const product = await FranchiseModel.createProduct(storeId, {
        productName,
        price
      });

      res.status(201).json({
        success: true,
        message: 'Product created successfully',
        data: product
      });
    } catch (error) {
      console.error('Error in createProduct:', error);
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // Update product
  static async updateProduct(req, res) {
    try {
      const { storeId } = req.params;
      const { productId } = req.params;
      const updateData = req.body;

      const product = await FranchiseModel.updateProduct(productId, storeId, updateData);

      res.json({
        success: true,
        message: 'Product updated successfully',
        data: product
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // Delete product
  static async deleteProduct(req, res) {
    try {
      const { storeId } = req.params;
      const { productId } = req.params;

      await FranchiseModel.deleteProduct(productId, storeId);

      res.json({
        success: true,
        message: 'Product deleted successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // Bulk create products
  static async bulkCreateProducts(req, res) {
    try {
      const { storeId } = req.params;
      const { products } = req.body;

      if (!Array.isArray(products) || products.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Products array is required and must not be empty'
        });
      }

      const createdProducts = await FranchiseModel.bulkCreateProducts(storeId, products);

      res.status(201).json({
        success: true,
        message: `${createdProducts.length} products created successfully`,
        data: createdProducts,
        count: createdProducts.length
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
}

module.exports = FranchiseController;
