import Joi from 'joi';

export const createTripSchema = Joi.object({
  name: Joi.string().min(2).required(),
  startDate: Joi.date().iso().required(),
  // Same-day trips are valid; only an end before the start is rejected.
  endDate: Joi.date().iso().min(Joi.ref('startDate')).required(),
  // Ignored: the owner is always the authenticated user (tripService.createTrip).
  ownerId: Joi.number().integer().positive(),
});

export const addTripDestinationSchema = Joi.object({
  destinationId: Joi.number().integer().positive().required(),
});

export const createInviteSchema = Joi.object({
  email: Joi.string().trim().email().max(254).required(),
  lang: Joi.string().valid('es', 'en').default('es'),
});

export const joinTripSchema = Joi.object({
  code: Joi.string().trim().min(4).max(40).required(),
});

export const updateTripSchema = Joi.object({
  name: Joi.string().min(2),
  startDate: Joi.date().iso(),
  endDate: Joi.date().iso().when('startDate', {
    is: Joi.exist(),
    then: Joi.date().min(Joi.ref('startDate')),
  }),
}).min(1);

export const addParticipantSchema = Joi.object({
  userId: Joi.number().integer().positive().required(),
  role: Joi.string().valid('OWNER', 'MEMBER').required(),
});
