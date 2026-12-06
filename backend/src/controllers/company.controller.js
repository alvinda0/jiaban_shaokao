const CompanyModel = require('../models/company.model');
const { success, error } = require('../utils/response');

// ==================== COMPANY CRUD ====================

// Get all companies (superuser only)
const getAllCompanies = async (req, res) => {
  try {
    const { page, limit, search, is_active } = req.query;
    
    const filters = {
      page: page || 1,
      limit: limit || 20,
      search,
      is_active: is_active !== undefined ? is_active === 'true' : undefined
    };

    const result = await CompanyModel.findAll(filters);
    return success(res, result.data, 'Companies retrieved successfully', 200, result.pagination);
  } catch (err) {
    console.error('Get all companies error:', err);
    return error(res, 'Failed to fetch companies', 500);
  }
};

// Get company by ID
const getCompanyById = async (req, res) => {
  try {
    const { id } = req.params;

    const company = await CompanyModel.findById(id);
    if (!company) {
      return error(res, 'Company not found', 404);
    }

    return success(res, company, 'Company retrieved successfully');
  } catch (err) {
    console.error('Get company error:', err);
    return error(res, 'Failed to fetch company', 500);
  }
};

// Get companies for current user
const getMyCompanies = async (req, res) => {
  try {
    const user_id = req.user?.id;

    if (!user_id) {
      return error(res, 'User not authenticated', 401);
    }

    const companies = await CompanyModel.findByUserId(user_id);
    return success(res, companies, 'Companies retrieved successfully');
  } catch (err) {
    console.error('Get my companies error:', err);
    return error(res, 'Failed to fetch companies', 500);
  }
};

// Create company
const createCompany = async (req, res) => {
  try {
    const { name, slug, description, logo_url, phone, email, address, city, province, postal_code, country, website } = req.body;
    const owner_id = req.user?.id;

    if (!name) {
      return error(res, 'Company name is required', 400);
    }

    if (!owner_id) {
      return error(res, 'User not authenticated', 401);
    }

    const company = await CompanyModel.create({
      name,
      slug,
      description,
      logo_url,
      phone,
      email,
      address,
      city,
      province,
      postal_code,
      country,
      website,
      owner_id,
      is_active: true
    });

    // Add owner as 'owner' role in company
    await CompanyModel.addUserToCompany(owner_id, company.id, 'owner', owner_id);

    return success(res, company, 'Company created successfully', 201);
  } catch (err) {
    console.error('Create company error:', err);
    return error(res, 'Failed to create company', 500);
  }
};

// Update company - support logo_url
const updateCompany = async (req, res) => {
  try {
    const { id } = req.params;
    const data = req.body;

    const company = await CompanyModel.findById(id);
    if (!company) {
      return error(res, 'Company not found', 404);
    }

    const updated = await CompanyModel.update(id, data);
    return success(res, updated, 'Company updated successfully');
  } catch (err) {
    console.error('Update company error:', err);
    return error(res, 'Failed to update company', 500);
  }
};

// Delete company
const deleteCompany = async (req, res) => {
  try {
    const { id } = req.params;

    const company = await CompanyModel.findById(id);
    if (!company) {
      return error(res, 'Company not found', 404);
    }

    await CompanyModel.delete(id);
    return success(res, { id }, 'Company deleted successfully');
  } catch (err) {
    console.error('Delete company error:', err);
    return error(res, 'Failed to delete company', 500);
  }
};

// ==================== COMPANY MEMBERS ====================

// Get company members
const getCompanyMembers = async (req, res) => {
  try {
    const { id } = req.params;
    const { role_name } = req.query;

    const company = await CompanyModel.findById(id);
    if (!company) {
      return error(res, 'Company not found', 404);
    }

    const members = await CompanyModel.getCompanyMembers(id, { role_name });
    return success(res, members, 'Company members retrieved successfully');
  } catch (err) {
    console.error('Get company members error:', err);
    return error(res, 'Failed to fetch company members', 500);
  }
};

// Add user to company
const addUserToCompany = async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id, role_name } = req.body;
    const assigned_by = req.user?.id;

    if (!user_id || !role_name) {
      return error(res, 'user_id and role_name are required', 400);
    }

    const company = await CompanyModel.findById(id);
    if (!company) {
      return error(res, 'Company not found', 404);
    }

    const userRole = await CompanyModel.addUserToCompany(user_id, id, role_name, assigned_by);
    return success(res, userRole, 'User added to company successfully', 201);
  } catch (err) {
    console.error('Add user to company error:', err);
    return error(res, 'Failed to add user to company', 500);
  }
};

// Remove user from company
const removeUserFromCompany = async (req, res) => {
  try {
    const { id, user_id } = req.params;

    const company = await CompanyModel.findById(id);
    if (!company) {
      return error(res, 'Company not found', 404);
    }

    const removed = await CompanyModel.removeUserFromCompany(user_id, id);
    if (!removed) {
      return error(res, 'User not found in company', 404);
    }

    return success(res, { user_id }, 'User removed from company successfully');
  } catch (err) {
    console.error('Remove user from company error:', err);
    return error(res, 'Failed to remove user from company', 500);
  }
};

module.exports = {
  getAllCompanies,
  getCompanyById,
  getMyCompanies,
  createCompany,
  updateCompany,
  deleteCompany,
  getCompanyMembers,
  addUserToCompany,
  removeUserFromCompany
};
