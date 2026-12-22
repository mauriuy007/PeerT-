import { Router } from 'express';
import * as inviteController from '../controllers/inviteController';

// The caller's own pending invites (matched by their account email).
const router = Router();

router.get('/', inviteController.listMyInvites);
router.post('/:inviteId/accept', inviteController.acceptInvite);
router.post('/:inviteId/decline', inviteController.declineInvite);

export default router;
