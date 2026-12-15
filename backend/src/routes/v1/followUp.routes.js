const express = require('express');
const followUpController = require('../../controllers/followUp.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { authorize } = require('../../middleware/rbac.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { MODULES, PERMISSIONS } = require('../../config/constants');
const { createFollowUpSchema, updateFollowUpSchema } = require('../../validators/followUp.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', authorize(MODULES.LEADS, PERMISSIONS.VIEW), followUpController.listFollowUps);
router.post(
  '/',
  authorize(MODULES.LEADS, PERMISSIONS.ADD),
  validate(createFollowUpSchema),
  followUpController.createFollowUp
);
router.patch(
  '/:id',
  authorize(MODULES.LEADS, PERMISSIONS.EDIT),
  validate(updateFollowUpSchema),
  followUpController.updateFollowUp
);

module.exports = router;
