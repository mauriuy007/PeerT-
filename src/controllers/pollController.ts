import { Request, Response } from 'express';
import { OpenPollExistsError, PollError, PollRoundChangedError } from '../errors/poll';
import * as pollService from '../services/pollService';

function handle(fn: (req: Request, res: Response) => Promise<void>) {
  return async (req: Request, res: Response) => {
    try {
      await fn(req, res);
    } catch (error) {
      if (error instanceof PollError) {
        res.status(error.status).json({
          error: error.message,
          code: error.code,
          ...(error instanceof OpenPollExistsError ? { pollId: error.pollId } : {}),
          ...(error instanceof PollRoundChangedError ? { round: error.round } : {}),
        });
        return;
      }
      console.error(error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
}

const pollId = (req: Request) => Number(req.params.pollId);

export const listTripPolls = handle(async (req, res) => {
  res.json(await pollService.listTripPolls(Number(req.params.id), req.user!.id));
});

export const createPoll = handle(async (req, res) => {
  const poll = await pollService.createPoll(Number(req.params.id), req.user!.id, req.body.title, req.body.destinationIds);
  res.status(201).json(poll);
});

export const getPoll = handle(async (req, res) => {
  res.json(await pollService.getPoll(pollId(req), req.user!.id));
});

export const vote = handle(async (req, res) => {
  res.json(await pollService.vote(pollId(req), req.user!.id, req.body.optionId, req.body.round));
});

export const closePoll = handle(async (req, res) => {
  res.json(await pollService.closePoll(pollId(req), req.user!.id));
});

export const decidePoll = handle(async (req, res) => {
  res.json(await pollService.decidePoll(pollId(req), req.user!.id, req.body.optionId));
});

export const deletePoll = handle(async (req, res) => {
  await pollService.deletePoll(pollId(req), req.user!.id);
  res.status(204).send();
});
