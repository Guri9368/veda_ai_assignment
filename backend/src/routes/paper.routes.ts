import { Router } from 'express';
import {
  getPaperHandler,
  regeneratePaperHandler,
  listPapersHandler,
} from '../controllers/paper.controller';

const router = Router();

router.get('/', listPapersHandler);
router.get('/:assignmentId', getPaperHandler);
router.post('/:assignmentId/regenerate', regeneratePaperHandler);

export default router;
