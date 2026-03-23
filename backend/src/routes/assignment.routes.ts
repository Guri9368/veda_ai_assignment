import { Router } from 'express';
import { body } from 'express-validator';
import {
  createAssignmentHandler,
  listAssignmentsHandler,
  getAssignmentHandler,
  getJobStatusHandler,
  deleteAssignmentHandler,
  upload,
} from '../controllers/assignment.controller';

const router = Router();

const validateAssignment = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  body('dueDate').notEmpty().withMessage('Due date is required').isISO8601().withMessage('Invalid date format'),
  body('additionalInstructions').optional().isLength({ max: 2000 }),
];

router.get('/', listAssignmentsHandler);
router.post('/', upload.single('file'), validateAssignment, createAssignmentHandler);
router.get('/:id', getAssignmentHandler);
router.delete('/:id', deleteAssignmentHandler);
router.get('/job/:jobId/status', getJobStatusHandler);

export default router;
