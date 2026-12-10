const UserService = require('../services/user.service');
const RoleModel = require('../models/role.model');
const { success, error } = require('../utils/response');

// GET /api/users/roles - Get all roles
const getRoles = async (req, res) => {
  try {
    const { role } = req.user;
    const roles = await RoleModel.findAll();
    
    let filteredRoles = roles;
    
    if (role === 'superuser') {
      // Superuser sees all roles
      filteredRoles = roles;
    } else if (role === 'owner') {
      // Owner can create admin, captain, kitchen, cashier (not superuser, not owner)
      filteredRoles = roles.filter(r => !['superuser', 'owner'].includes(r.name));
    } else {
      // Other roles (admin, captain, etc) cannot see superuser
      filteredRoles = roles.filter(r => r.name !== 'superuser');
    }
    
    return success(res, filteredRoles, 'Roles retrieved');
  } catch (err) {
    console.error(err);
    return error(res, 'Internal Server Error', 500);
  }
};

// GET /api/users - Get all users or users by store
const getAll = async (req, res) => {
  try {
    const { role, store_id, id: userId } = req.user;
    
    console.log('getAll called:', { role, store_id, userId });
    
    let users;
    if (role === 'superuser') {
      // Superuser sees all users
      users = await UserService.getAllUsers();
    } else if (role === 'owner') {
      // Owner sees users from their assigned stores only
      console.log('Fetching users for owner:', userId);
      users = await UserService.getUsersByOwner(userId);
    } else {
      // Non-superuser, non-owner only sees users from their store
      users = await UserService.getUsersByStore(store_id);
    }
    
    console.log('getAll returning users:', users.length);
    
    // Remove passwords from all users
    const usersWithoutPasswords = users.map(user => {
      const { password, ...userData } = user;
      return userData;
    });
    
    return success(res, usersWithoutPasswords, 'Users retrieved');
  } catch (err) {
    console.error(err);
    return error(res, err.message || 'Internal Server Error', err.status || 500);
  }
};

// GET /api/users/:id - Get user by ID
const getById = async (req, res) => {
  try {
    const user = await UserService.getUserById(req.params.id);
    // Don't return password
    const { password, ...userData } = user;
    return success(res, userData, 'User retrieved');
  } catch (err) {
    console.error(err);
    return error(res, err.message || 'Internal Server Error', err.status || 500);
  }
};

// POST /api/users - Create user
const create = async (req, res) => {
  try {
    const { name, email, password, role_id, store_id, is_active } = req.body;

    if (!name || !email || !password || !role_id) {
      return error(res, 'Name, email, password, and role are required', 400);
    }

    const userData = {
      name,
      email,
      password, // Pass raw password, service will hash it
      role_id,
      store_id: store_id || null,
      is_active: is_active !== undefined ? is_active : 1
    };

    const user = await UserService.createUser(userData);
    return success(res, user, 'User created', 201);
  } catch (err) {
    console.error(err);
    return error(res, err.message || 'Internal Server Error', err.status || 500);
  }
};

// PUT /api/users/:id - Update user
const update = async (req, res) => {
  try {
    const { name, email, password, role_id, store_id, is_active } = req.body;

    const updateData = {};
    
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;
    if (role_id !== undefined) updateData.role_id = role_id;
    if (store_id !== undefined) updateData.store_id = store_id;
    if (is_active !== undefined) updateData.is_active = is_active;
    
    // Hash password jika ada
    if (password && password.trim() !== '') {
      updateData.password = await bcrypt.hash(password, 10);
    }

    const user = await UserService.updateUser(req.params.id, updateData);
    return success(res, user, 'User updated');
  } catch (err) {
    console.error(err);
    return error(res, err.message || 'Internal Server Error', err.status || 500);
  }
};

// DELETE /api/users/:id - Delete user
const deleteUser = async (req, res) => {
  try {
    await UserService.deleteUser(req.params.id);
    return success(res, null, 'User deleted');
  } catch (err) {
    console.error(err);
    return error(res, err.message || 'Internal Server Error', err.status || 500);
  }
};

// PUT /api/users/:id/pin - Update user PIN (only captain and superuser)
const updatePin = async (req, res) => {
  try {
    const { pin } = req.body;
    const userId = req.params.id;
    const currentUser = req.user;
    const { pool } = require('../config/db');

    // Check authorization - user can only update their own PIN, or superuser can update anyone
    if (currentUser.id !== userId && currentUser.role !== 'superuser') {
      return error(res, 'Unauthorized. You can only update your own PIN', 403);
    }

    // Check if user has captain or superuser role
    const userResult = await pool.query(
      'SELECT u.id, r.name as role FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return error(res, 'User not found', 404);
    }

    const userRole = userResult.rows[0].role;
    if (!['captain', 'superuser'].includes(userRole)) {
      return error(res, 'Only Captain and Superuser can have PIN', 403);
    }

    // Validate PIN format (6 digits)
    if (!pin || !/^\d{6}$/.test(pin)) {
      return error(res, 'PIN must be exactly 6 digits', 400);
    }

    // Update PIN in database
    const result = await pool.query(
      'UPDATE users SET pin = $1 WHERE id = $2 RETURNING id, email, pin',
      [pin, userId]
    );

    if (result.rows.length === 0) {
      return error(res, 'Failed to update PIN', 500);
    }

    console.log(`✅ PIN updated for user ${userId}`);
    return success(res, { id: result.rows[0].id, email: result.rows[0].email }, 'PIN updated successfully', 200);
  } catch (err) {
    console.error('Update PIN error:', err);
    return error(res, err.message || 'Failed to update PIN', 500);
  }
};

// GET /api/users/:id/stores - Get stores accessible by user (for owner)
const getUserStores = async (req, res) => {
  try {
    const { id: userId } = req.params;
    const { role } = req.user;
    const UserModel = require('../models/user.model');

    // Get user to check their role
    const user = await UserService.getUserById(userId);
    
    if (!user) {
      return error(res, 'User not found', 404);
    }

    // Only superuser and owner can have multiple stores
    if (user.role_name !== 'owner' && user.role_name !== 'superuser') {
      return error(res, 'User is not an owner or superuser', 400);
    }

    const stores = await UserModel.getAccessibleStores(userId, user.role_name, user.store_id);
    return success(res, stores, 'User stores retrieved');
  } catch (err) {
    console.error(err);
    return error(res, err.message || 'Internal Server Error', err.status || 500);
  }
};

// POST /api/users/:id/stores/:storeId - Add store access for owner
const addStoreAccess = async (req, res) => {
  try {
    const { id: userId, storeId } = req.params;
    const { role } = req.user;
    const UserModel = require('../models/user.model');

    // Only superuser can manage store access
    if (role !== 'superuser') {
      return error(res, 'Only superuser can manage store access', 403);
    }

    // Get user to verify they're owner
    const user = await UserService.getUserById(userId);
    
    if (!user) {
      return error(res, 'User not found', 404);
    }

    if (user.role_name !== 'owner') {
      return error(res, 'User is not an owner', 400);
    }

    // Add store access
    await UserModel.addStoreAccess(userId, storeId);
    const stores = await UserModel.getAccessibleStores(userId, 'owner', null);
    
    return success(res, stores, 'Store access added', 201);
  } catch (err) {
    console.error(err);
    return error(res, err.message || 'Internal Server Error', err.status || 500);
  }
};

// DELETE /api/users/:id/stores/:storeId - Remove store access for owner
const removeStoreAccess = async (req, res) => {
  try {
    const { id: userId, storeId } = req.params;
    const { role } = req.user;
    const UserModel = require('../models/user.model');

    // Only superuser can manage store access
    if (role !== 'superuser') {
      return error(res, 'Only superuser can manage store access', 403);
    }

    // Get user to verify they're owner
    const user = await UserService.getUserById(userId);
    
    if (!user) {
      return error(res, 'User not found', 404);
    }

    if (user.role_name !== 'owner') {
      return error(res, 'User is not an owner', 400);
    }

    // Check owner has at least one store remaining
    const currentStores = await UserModel.getAccessibleStores(userId, 'owner', null);
    if (currentStores.length <= 1) {
      return error(res, 'Owner must have at least one store assigned', 400);
    }

    // Remove store access
    await UserModel.removeStoreAccess(userId, storeId);
    const stores = await UserModel.getAccessibleStores(userId, 'owner', null);
    
    return success(res, stores, 'Store access removed');
  } catch (err) {
    console.error(err);
    return error(res, err.message || 'Internal Server Error', err.status || 500);
  }
};

// DELETE /api/users/:id/pin - Remove user PIN (only superuser)
const removePin = async (req, res) => {
  try {
    const userId = req.params.id;
    const currentUser = req.user;
    const { pool } = require('../config/db');

    // Only superuser can remove PIN
    if (currentUser.role !== 'superuser') {
      return error(res, 'Unauthorized. Only Superuser can remove PIN', 403);
    }

    // Remove PIN from database
    const result = await pool.query(
      'UPDATE users SET pin = NULL WHERE id = $1 RETURNING id, email',
      [userId]
    );

    if (result.rows.length === 0) {
      return error(res, 'User not found', 404);
    }

    console.log(`✅ PIN removed for user ${userId}`);
    return success(res, { id: result.rows[0].id, email: result.rows[0].email }, 'PIN removed successfully', 200);
  } catch (err) {
    console.error('Remove PIN error:', err);
    return error(res, err.message || 'Failed to remove PIN', 500);
  }
};

module.exports = { getRoles, getAll, getById, create, update, deleteUser, updatePin, removePin, getUserStores, addStoreAccess, removeStoreAccess };
