import { Router } from 'express';
import {
  getLeads,
  getLeadById,
  createLead,
  updateLead,
  updateLeadStatus,
  addLeadNote,
  deleteLead,
  batchImportLeads,
  sendLeadEmail,
  recordFollowUp,
  generateAIPitch,
} from '../controllers/leadController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = Router();

// All lead routes require authentication
router.use(authenticate);

router.get('/', getLeads);
router.get('/:id', getLeadById);
router.post('/', createLead);
router.put('/:id', updateLead);
router.patch('/:id/status', updateLeadStatus);
router.post('/:id/notes', addLeadNote);
router.post('/:id/followup', recordFollowUp);
router.post('/:id/ai-pitch', generateAIPitch);
router.delete('/:id', deleteLead);
router.post('/batch/import', batchImportLeads);
router.post('/email/send', sendLeadEmail);

export default router;
