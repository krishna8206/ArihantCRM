const express = require('express');
const leadController = require('../../controllers/lead.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { authorize } = require('../../middleware/rbac.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { uploadExcel } = require('../../middleware/upload.middleware');
const { MODULES, PERMISSIONS } = require('../../config/constants');
const {
  createLeadSchema,
  updateLeadSchema,
  transitionStageSchema,
  bulkCategorySchema,
} = require('../../validators/lead.validator');

const router = express.Router();

router.use(authenticate);

router.get('/pipeline', authorize(MODULES.LEADS, PERMISSIONS.VIEW), leadController.getPipelineSummary);
router.get('/export/excel', authorize(MODULES.LEADS, PERMISSIONS.EXPORT), leadController.exportLeadsExcel);
router.post(
  '/bulk/import',
  authorize(MODULES.LEADS, PERMISSIONS.ADD),
  uploadExcel.single('file'),
  leadController.bulkImportLeads
);
router.patch(
  '/bulk/category',
  authorize(MODULES.LEADS, PERMISSIONS.EDIT),
  validate(bulkCategorySchema),
  leadController.bulkAssignCategory
);

router.get('/', authorize(MODULES.LEADS, PERMISSIONS.VIEW), leadController.listLeads);
router.post(
  '/',
  authorize(MODULES.LEADS, PERMISSIONS.ADD),
  validate(createLeadSchema),
  leadController.createLead
);
router.get('/:id', authorize(MODULES.LEADS, PERMISSIONS.VIEW), leadController.getLeadById);
router.patch(
  '/:id',
  authorize(MODULES.LEADS, PERMISSIONS.EDIT),
  validate(updateLeadSchema),
  leadController.updateLead
);
router.patch(
  '/:id/stage',
  authorize(MODULES.LEADS, PERMISSIONS.EDIT),
  validate(transitionStageSchema),
  leadController.transitionStage
);
router.delete('/:id', authorize(MODULES.LEADS, PERMISSIONS.DELETE), leadController.deleteLead);

module.exports = router;
