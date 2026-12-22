import { Request, Response } from 'express';
import { AiDeclinedError } from '../errors/ai';
import { ExternalServiceError } from '../errors/externalService';
import { TripNotFoundError } from '../errors/notFound';
import * as recommendationService from '../services/recommendationService';

export async function recommendDestinations(req: Request, res: Response) {
  try {
    res.json(await recommendationService.recommendDestinations(Number(req.params.id), req.body));
  } catch (error) {
    if (error instanceof TripNotFoundError) {
      res.status(404).json({ error: error.message });
      return;
    }
    if (error instanceof AiDeclinedError) {
      res.status(422).json({ error: error.message });
      return;
    }
    if (error instanceof ExternalServiceError) {
      res.status(502).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
}
