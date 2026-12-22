import Joi from 'joi';
import { MAX_OPTIONS } from '../services/pollService';

export const createPollSchema = Joi.object({
  title: Joi.string().trim().min(1).max(120).required(),
  destinationIds: Joi.array()
    .items(Joi.number().integer().positive())
    .min(2)
    .max(MAX_OPTIONS)
    .unique()
    .required(),
});

export const pollOptionSchema = Joi.object({
  optionId: Joi.number().integer().positive().required(),
});

/** `round` is the round the voter saw: a vote sent just before a runoff started must not land in it. */
export const voteSchema = Joi.object({
  optionId: Joi.number().integer().positive().required(),
  round: Joi.number().integer().min(1).required(),
});
