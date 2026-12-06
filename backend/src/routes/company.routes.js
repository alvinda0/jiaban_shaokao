const express = require('express');
const router = express.Router();
const companyController = require('../controllers/company.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

// Public (no auth required) - get companies for current logged-in user
router.get('/my-companies', authenticate, companyController.getMyCompanies);

// Protected - superuser only
router.get('/', authenticate, authorize(['superuser']), companyController.getAllCompanies);
router.post('/', authenticate, authorize(['superuser']), companyController.createCompany);

// Protected - superuser + owner
router.get('/:id', authenticate, authorize(['superuser', 'owner']), companyController.getCompanyById);
router.put('/:id', authenticate, authorize(['superuser', 'owner']), companyController.updateCompany);
router.delete('/:id', authenticate, authorize(['superuser']), companyController.deleteCompany);

// Company Members Management - superuser + owner
router.get('/:id/members', authenticate, authorize(['superuser', 'owner']), companyController.getCompanyMembers);
router.post('/:id/members', authenticate, authorize(['superuser', 'owner']), companyController.addUserToCompany);
router.delete('/:id/members/:user_id', authenticate, authorize(['superuser', 'owner']), companyController.removeUserFromCompany);

module.exports = router;
