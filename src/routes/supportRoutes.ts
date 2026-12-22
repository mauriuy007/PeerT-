import { Router } from 'express';
import * as supportController from '../controllers/supportController';
import { requireAiEnabled, supportLimit, validateSupportMessage } from '../middlewares/aiMiddleware';

const router = Router();

router.post('/messages', requireAiEnabled, validateSupportMessage, supportLimit, supportController.sendMessage);
router.get('/conversations/:id', supportController.getConversation);

export default router;
