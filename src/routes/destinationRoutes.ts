import { Router } from 'express';
import * as destinationController from '../controllers/destinationController';
import {
  validateCreateDestination,
  validateFromPlace,
  validateSearchDestinations,
} from '../middlewares/destinationMiddleware';
import { placesRateLimit } from '../middlewares/placesRateLimit';

const router = Router();

router.get('/search', placesRateLimit, validateSearchDestinations, destinationController.searchDestinations);
router.post('/from-place', placesRateLimit, validateFromPlace, destinationController.getOrCreateFromPlace);

// Destinations are shared by every trip, so there is no update or delete: any
// user could have changed another group's trip. To take one out of a trip, use
// DELETE /api/trips/:id/destinations/:destinationId.
router.post('/', validateCreateDestination, destinationController.createDestination);
router.get('/', destinationController.getAllDestinations);
router.get('/:id', destinationController.getDestinationById);

export default router;
