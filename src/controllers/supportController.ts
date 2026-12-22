import { Request, Response } from 'express';
import { AiDeclinedError, SupportConversationNotFoundError } from '../errors/ai';
import { ExternalServiceError } from '../errors/externalService';
import * as supportService from '../services/supportService';

export async function sendMessage(req: Request, res: Response) {
  try {
    const { message, conversationId } = req.body;
    res.json(await supportService.sendMessage(req.user!.id, message, conversationId));
  } catch (error) {
    if (error instanceof SupportConversationNotFoundError) {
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

export async function getConversation(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid conversation id' });
    return;
  }
  try {
    res.json(await supportService.getConversation(id, req.user!.id));
  } catch (error) {
    if (error instanceof SupportConversationNotFoundError) {
      res.status(404).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
}
