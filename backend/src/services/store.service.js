const StoreModel = require('../models/store.model');

class StoreService {
 
  static async getAllStores() {
    return await StoreModel.findAll();
  }

 
  static async getActiveStores() {
    return await StoreModel.findActive();
  }

 
  static async getStoreById(id) {
    const store = await StoreModel.findById(id);
    if (!store) {
      throw { status: 404, message: 'Store not found' };
    }
    return store;
  }

 
  static async createStore(storeData) {
    const { name, address, phone, logo_url, timezone, opening_time, closing_time } = storeData;

    if (!name || name.trim() === '') {
      throw { status: 400, message: 'Store name is required' };
    }

    // Validate timezone format (optional - defaults to Asia/Jakarta)
    const tzRegex = /^[A-Za-z/_]+$/;
    if (timezone && !tzRegex.test(timezone)) {
      throw { status: 400, message: 'Invalid timezone format' };
    }

    // Validate operating hours format (HH:MM)
    const timeRegex = /^([0-1][0-9]|2[0-3]):([0-5][0-9])$/;
    if (opening_time && !timeRegex.test(opening_time)) {
      throw { status: 400, message: 'Invalid opening_time format. Use HH:MM (00:00-23:59)' };
    }
    if (closing_time && !timeRegex.test(closing_time)) {
      throw { status: 400, message: 'Invalid closing_time format. Use HH:MM (00:00-23:59)' };
    }

    const result = await StoreModel.create({ 
      name, 
      address, 
      phone, 
      logo_url,
      timezone: timezone || 'Asia/Jakarta',
      opening_time,
      closing_time
    });
    return await StoreModel.findById(result.id || result.insertId);
  }

 
  static async updateStore(id, updateData) {
    const store = await StoreModel.findById(id);
    if (!store) {
      throw { status: 404, message: 'Store not found' };
    }

    if (updateData.name !== undefined && updateData.name.trim() === '') {
      throw { status: 400, message: 'Store name cannot be empty' };
    }

    // Validate timezone if provided
    if (updateData.timezone) {
      const tzRegex = /^[A-Za-z/_]+$/;
      if (!tzRegex.test(updateData.timezone)) {
        throw { status: 400, message: 'Invalid timezone format' };
      }
    }

    // Validate operating hours if provided (HH:MM)
    const timeRegex = /^([0-1][0-9]|2[0-3]):([0-5][0-9])$/;
    if (updateData.opening_time && !timeRegex.test(updateData.opening_time)) {
      throw { status: 400, message: 'Invalid opening_time format. Use HH:MM (00:00-23:59)' };
    }
    if (updateData.closing_time && !timeRegex.test(updateData.closing_time)) {
      throw { status: 400, message: 'Invalid closing_time format. Use HH:MM (00:00-23:59)' };
    }

    await StoreModel.update(id, updateData);
    return await StoreModel.findById(id);
  }

 
  static async deleteStore(id) {
    const store = await StoreModel.findById(id);
    if (!store) {
      throw { status: 404, message: 'Store not found' };
    }

    await StoreModel.delete(id);
    return { message: 'Store deleted successfully' };
  }
}

module.exports = StoreService;
