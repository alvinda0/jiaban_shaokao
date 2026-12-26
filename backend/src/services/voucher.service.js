const VoucherModel = require('../models/voucher.model');

class VoucherService {
  static async getAllVouchers(storeId = null) {
    return await VoucherModel.findAll(storeId);
  }

  static async getVoucherById(id) {
    const voucher = await VoucherModel.findById(id);
    if (!voucher) {
      throw { status: 404, message: 'Voucher not found' };
    }
    return voucher;
  }

  static async createVoucher(data) {
    const existing = await VoucherModel.findByCode(data.code);
    if (existing) {
      throw { status: 400, message: 'Voucher code already exists' };
    }

    if (data.type === 'discount') {
      if (!data.discount_type || !data.discount_value) {
        throw { status: 400, message: 'Discount type and value are required for discount voucher' };
      }
      if (data.discount_type === 'percentage' && (data.discount_value < 0 || data.discount_value > 100)) {
        throw { status: 400, message: 'Percentage discount must be between 0 and 100' };
      }
    } else if (data.type === 'bundle') {
      if (!data.bundle_product_id || !data.bundle_qty || !data.bundle_price) {
        throw { status: 400, message: 'Product, quantity, and price are required for bundle voucher' };
      }
    }

    const result = await VoucherModel.create(data);
    return await VoucherModel.findById(result.insertId);
  }

  static async updateVoucher(id, data) {
    const voucher = await VoucherModel.findById(id);
    if (!voucher) {
      throw { status: 404, message: 'Voucher not found' };
    }

    if (data.code && data.code !== voucher.code) {
      const existing = await VoucherModel.findByCode(data.code);
      if (existing) {
        throw { status: 400, message: 'Voucher code already exists' };
      }
    }

    await VoucherModel.update(id, data);
    return await VoucherModel.findById(id);
  }

  static async deleteVoucher(id) {
    const voucher = await VoucherModel.findById(id);
    if (!voucher) {
      throw { status: 404, message: 'Voucher not found' };
    }

    await VoucherModel.delete(id);
    return { message: 'Voucher deleted successfully' };
  }

 
  static async validateVoucher(code, cart, userId = null, skipMinPurchaseCheck = false) {
    console.log('🔍 VoucherService.validateVoucher called with:', {
      code,
      cart_subtotal: cart?.subtotal,
      cart_items: cart?.items?.length || 0,
      userId,
      skipMinPurchaseCheck
    });

    const voucher = await VoucherModel.findByCode(code);
    
    if (!voucher) {
      throw { status: 404, message: 'Voucher not found' };
    }

    if (!voucher.is_active) {
      throw { status: 400, message: 'Voucher is not active' };
    }

    const now = new Date();
    const validFrom = new Date(voucher.valid_from);
    const validUntil = new Date(voucher.valid_until);

    if (now < validFrom) {
      throw { status: 400, message: 'Voucher not yet valid' };
    }

    if (now > validUntil) {
      throw { status: 400, message: 'Voucher has expired' };
    }

    if (voucher.usage_limit && voucher.usage_count >= voucher.usage_limit) {
      throw { status: 400, message: 'Voucher usage limit reached' };
    }

    if (voucher.usage_per_user && userId) {
      const userUsageCount = await VoucherModel.getUserUsageCount(voucher.id, userId);
      if (userUsageCount >= voucher.usage_per_user) {
        throw { status: 400, message: 'You have reached the usage limit for this voucher' };
      }
    }

    // Validate cart data
    if (!cart || typeof cart !== 'object') {
      throw { status: 400, message: 'Invalid cart data' };
    }

    // Filter cart items based on scope_type
    let applicableItems = cart.items || [];
    
    console.log('🔎 Voucher scope_type:', voucher.scope_type);
    console.log('📦 Voucher categories:', voucher.categories);
    console.log('📦 Voucher products:', voucher.products);
    console.log('🛒 Cart items before filtering:', applicableItems.map(item => ({
      product_id: item.product_id,
      category_id: item.category_id,
      quantity: item.quantity,
      price: item.price
    })));
    
    if (voucher.scope_type === 'category') {
      applicableItems = applicableItems.filter(item => {
        // Item harus memiliki salah satu kategori dari voucher_categories
        const isApplicable = voucher.categories && voucher.categories.some(cat => cat.id === item.category_id);
        console.log(`  → Item ${item.product_id} (category ${item.category_id}): ${isApplicable ? '✅ applicable' : '❌ not applicable'}`);
        return isApplicable;
      });
    } else if (voucher.scope_type === 'item') {
      applicableItems = applicableItems.filter(item => {
        // Item harus ada di voucher_items
        const isApplicable = voucher.products && voucher.products.some(prod => prod.id === item.product_id);
        console.log(`  → Item ${item.product_id}: ${isApplicable ? '✅ applicable' : '❌ not applicable'}`);
        return isApplicable;
      });
    }
    
    console.log('✅ Applicable items after filtering:', applicableItems.length);
    
    // Jika ada scope dan tidak ada items yang applicable
    if ((voucher.scope_type === 'category' || voucher.scope_type === 'item') && applicableItems.length === 0) {
      const scopeLabel = voucher.scope_type === 'category' ? 'kategori' : 'produk';
      throw { 
        status: 400, 
        message: `Voucher ini hanya berlaku untuk ${scopeLabel} tertentu. Tidak ada item yang applicable di keranjang Anda.` 
      };
    }

    // Hitung subtotal dari applicable items
    let applicableSubtotal = 0;
    if (applicableItems.length > 0) {
      applicableSubtotal = applicableItems.reduce((sum, item) => {
        return sum + (parseFloat(item.price || 0) * parseFloat(item.quantity || 0));
      }, 0);
    }

    if (!Number.isFinite(applicableSubtotal)) {
      throw { status: 400, message: 'Invalid cart subtotal' };
    }

    let discount = 0;
    let bundleApplied = false;
    let bundleItemCount = 0;

    if (voucher.type === 'discount') {
      // Check minimum purchase (skip during recalculation)
      if (!skipMinPurchaseCheck && applicableSubtotal < voucher.min_purchase) {
        throw { 
          status: 400, 
          message: `Minimum purchase of Rp ${Math.round(voucher.min_purchase).toLocaleString('id-ID')} required` 
        };
      }

      console.log('💰 Calculating discount:', {
        applicable_subtotal: applicableSubtotal,
        discount_type: voucher.discount_type,
        discount_value: voucher.discount_value,
        max_discount: voucher.max_discount,
        skipMinPurchaseCheck
      });

      if (voucher.discount_type === 'percentage') {
        discount = (applicableSubtotal * parseFloat(voucher.discount_value)) / 100;
        
        console.log('📊 Percentage discount calculated:', discount);
        
        if (voucher.max_discount) {
          const maxDiscount = parseFloat(voucher.max_discount);
          if (discount > maxDiscount) {
            console.log('🔒 Applying max_discount limit:', maxDiscount);
            discount = maxDiscount;
          }
        }
        
        console.log('✅ Final discount amount:', discount);
      } else if (voucher.discount_type === 'fixed') {
        discount = parseFloat(voucher.discount_value);
        
        if (discount > applicableSubtotal) {
          discount = applicableSubtotal;
        }
      }
    } else if (voucher.type === 'bundle') {
      const bundleItem = applicableItems.find(item => item.product_id === voucher.bundle_product_id);
      
      if (!bundleItem || bundleItem.quantity < voucher.bundle_qty) {
        throw { 
          status: 400, 
          message: `This voucher requires ${voucher.bundle_qty}x ${voucher.bundle_product_name}` 
        };
      }

      const normalPrice = parseFloat(voucher.bundle_product_price) * parseFloat(voucher.bundle_qty);
      const bundlePrice = parseFloat(voucher.bundle_price);
      discount = normalPrice - bundlePrice;
      bundleApplied = true;
      bundleItemCount = voucher.bundle_qty;
    }

    // Validate discount
    if (!Number.isFinite(discount)) {
      console.error('❌ Discount is NaN!', {
        discount,
        applicable_subtotal: applicableSubtotal,
        voucher_discount_type: voucher.discount_type,
        voucher_discount_value: voucher.discount_value,
        voucher_max_discount: voucher.max_discount
      });
      throw { status: 400, message: `Invalid discount calculation: ${discount}` };
    }

    // Hitung final total dari cart subtotal (not applicable subtotal)
    const cartSubtotal = parseFloat(cart.subtotal || 0);
    const finalTotal = Math.round(cartSubtotal - discount);

    return {
      voucher: {
        id: voucher.id,
        code: voucher.code,
        name: voucher.name,
        type: voucher.type,
        discount_type: voucher.discount_type,
        bundle_product_id: voucher.bundle_product_id,
        bundle_qty: voucher.bundle_qty,
        scope_type: voucher.scope_type,
        scope_info: voucher.scope_type === 'category' 
          ? voucher.categories 
          : voucher.scope_type === 'item'
          ? voucher.products
          : null
      },
      discount: Math.round(discount),
      applicable_items_count: applicableItems.length,
      applicable_subtotal: Math.round(applicableSubtotal),
      bundleApplied,
      bundleItemCount,
      finalTotal
    };
  }
}

module.exports = VoucherService;
