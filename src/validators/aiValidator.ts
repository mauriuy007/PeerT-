import Joi from 'joi';

export const INTERESTS = [
  'beach', 'nature', 'culture', 'food', 'nightlife', 'adventure', 'relax', 'shopping',
] as const;

export const recommendationsSchema = Joi.object({
  interests: Joi.array().items(Joi.string().valid(...INTERESTS)).unique().default([]),
  budget: Joi.string().valid('low', 'mid', 'high').default('mid'),
  origin: Joi.string().trim().max(100).allow(''),
  note: Joi.string().trim().max(300).allow(''),
  language: Joi.string().valid('en', 'es').default('en'),
});

export const supportMessageSchema = Joi.object({
  conversationId: Joi.number().integer().positive(),
  message: Joi.string().trim().min(1).max(2000).required(),
});
