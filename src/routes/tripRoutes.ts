import { Router } from 'express';
import * as inviteController from '../controllers/inviteController';
import * as pollController from '../controllers/pollController';
import * as recommendationController from '../controllers/recommendationController';
import * as tripController from '../controllers/tripController';
import { recommendationsLimit, requireAiEnabled, validateRecommendations } from '../middlewares/aiMiddleware';
import { inviteEmailRateLimit, joinRateLimit } from '../middlewares/inviteRateLimits';
import { pollWriteRateLimit, validateCreatePoll } from '../middlewares/pollMiddleware';
import {
  checkTripMembership,
  checkTripOwner,
  validateAddParticipant,
  validateAddTripDestination,
  validateCreateInvite,
  validateCreateTrip,
  validateJoinTrip,
  validateUpdateTrip,
} from '../middlewares/tripMiddleware';

const router = Router();

router.post('/', validateCreateTrip, tripController.createTrip);
router.post('/join', joinRateLimit, validateJoinTrip, inviteController.joinByCode);
router.get('/', tripController.getAllTrips);
router.get('/:id', checkTripMembership, tripController.getTripById);
router.put('/:id', checkTripOwner, validateUpdateTrip, tripController.updateTrip);
router.delete('/:id', checkTripOwner, tripController.deleteTrip);
// Deprecated: needs the other user's id. Invites below are the real flow.
router.post('/:id/participants', checkTripOwner, validateAddParticipant, tripController.addParticipant);
// Owner removes someone, or a member removes themselves (leave).
router.delete('/:id/participants/:userId', checkTripMembership, inviteController.removeParticipant);

router.get('/:id/invites', checkTripMembership, inviteController.listTripInvites);
router.post('/:id/invites', checkTripMembership, inviteEmailRateLimit, validateCreateInvite, inviteController.createInvite);
router.delete('/:id/invites/:inviteId', checkTripMembership, inviteController.revokeInvite);
router.post('/:id/invite-code/reset', checkTripOwner, inviteController.resetInviteCode);

router.get('/:id/destinations', checkTripMembership, tripController.listTripDestinations);
router.post('/:id/destinations', checkTripMembership, validateAddTripDestination, tripController.addTripDestination);
router.delete('/:id/destinations/:destinationId', checkTripMembership, tripController.removeTripDestination);

router.get('/:id/polls', checkTripMembership, pollController.listTripPolls);
router.post('/:id/polls', checkTripMembership, pollWriteRateLimit, validateCreatePoll, pollController.createPoll);

router.post(
  '/:id/recommendations',
  requireAiEnabled,
  checkTripMembership,
  validateRecommendations,
  recommendationsLimit,
  recommendationController.recommendDestinations,
);

export default router;
