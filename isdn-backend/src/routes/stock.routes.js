const express = require('express');
const router = express.Router();
const stockController = require('../controllers/stock.controller');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth);
router.use(requireRole('RDC_STAFF', 'STAFF', 'ADMIN')); // Only Staff/Admin can manage stock

router.get('/requests', stockController.getTransferRequests);
router.post('/requests', stockController.createTransferRequest);
router.patch('/requests/:id', stockController.updateTransferStatus);
router.get('/rdcs', stockController.getOtherRdcs);

module.exports = router;
