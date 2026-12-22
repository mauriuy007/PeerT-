import { Request, Response, NextFunction, Router } from 'express';
import * as pollController from '../controllers/pollController';
import { pollWriteRateLimit, validatePollOption, validateVote } from '../middlewares/pollMiddleware';

const router = Router();

// Membership is checked in the service, which has to load the poll anyway.
function validPollId(req: Request, res: Response, next: NextFunction) {
  const id = Number(req.params.pollId);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(404).json({ error: 'Poll not found', code: 'POLL_NOT_FOUND' });
    return;
  }
  next();
}

router.get('/:pollId', validPollId, pollController.getPoll);
router.post('/:pollId/vote', validPollId, pollWriteRateLimit, validateVote, pollController.vote);
router.post('/:pollId/close', validPollId, pollWriteRateLimit, pollController.closePoll);
router.post('/:pollId/decide', validPollId, pollWriteRateLimit, validatePollOption, pollController.decidePoll);
router.delete('/:pollId', validPollId, pollWriteRateLimit, pollController.deletePoll);

export default router;
