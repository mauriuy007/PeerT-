import { Request, Response } from 'express';
import { ForbiddenError } from '../errors/auth';
import { DestinationAlreadyInTripError, UserAlreadyInTripError } from '../errors/conflict';
import { DestinationNotFoundError, TripDestinationNotFoundError, TripNotFoundError } from '../errors/notFound';
import * as tripService from '../services/tripService';

export async function createTrip(req: Request, res: Response) {
  try {
    const trip = await tripService.createTrip(req.body, req.user!.id);
    res.status(201).json(trip);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getTripById(req: Request, res: Response) {
  try {
    const trip = await tripService.getTripById(Number(req.params.id));
    res.json(trip);
  } catch (error) {
    if (error instanceof TripNotFoundError) {
      res.status(404).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getAllTrips(req: Request, res: Response) {
  try {
    const trips = await tripService.getAllTrips(req.user!.id);
    res.json(trips);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function updateTrip(req: Request, res: Response) {
  try {
    const trip = await tripService.updateTrip(Number(req.params.id), req.body);
    res.json(trip);
  } catch (error) {
    if (error instanceof TripNotFoundError) {
      res.status(404).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function deleteTrip(req: Request, res: Response) {
  try {
    await tripService.deleteTrip(Number(req.params.id));
    res.status(204).send();
  } catch (error) {
    if (error instanceof TripNotFoundError) {
      res.status(404).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function addParticipant(req: Request, res: Response) {
  try {
    const participant = await tripService.addParticipant(Number(req.params.id), req.body);
    res.status(201).json(participant);
  } catch (error) {
    if (error instanceof TripNotFoundError) {
      res.status(404).json({ error: error.message });
      return;
    }
    if (error instanceof UserAlreadyInTripError) {
      res.status(409).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function removeParticipant(req: Request, res: Response) {
  try {
    await tripService.removeParticipant(Number(req.params.id), Number(req.params.userId));
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function listTripDestinations(req: Request, res: Response) {
  try {
    res.json(await tripService.listTripDestinations(Number(req.params.id)));
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function addTripDestination(req: Request, res: Response) {
  try {
    const link = await tripService.addTripDestination(Number(req.params.id), req.body.destinationId, req.user!.id);
    res.status(201).json(link);
  } catch (error) {
    if (error instanceof DestinationNotFoundError) {
      res.status(404).json({ error: error.message });
      return;
    }
    if (error instanceof DestinationAlreadyInTripError) {
      res.status(409).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function removeTripDestination(req: Request, res: Response) {
  try {
    await tripService.removeTripDestination(Number(req.params.id), Number(req.params.destinationId), req.user!.id);
    res.status(204).send();
  } catch (error) {
    if (error instanceof TripDestinationNotFoundError) {
      res.status(404).json({ error: error.message });
      return;
    }
    if (error instanceof ForbiddenError) {
      res.status(403).json({ error: 'Only whoever added this destination or the trip owner can remove it' });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
}
