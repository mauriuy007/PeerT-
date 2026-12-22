import Joi from 'joi';

export const createUserSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  name: Joi.string().min(2).max(30).required(),
  lastName: Joi.string().min(2).max(30).required(),
  /** Language of the verification email sent on signup. */
  lang: Joi.string().valid('es', 'en'),
});

export const updateUserSchema = Joi.object({
  email: Joi.string().email(),
  name: Joi.string().min(2).max(30),
  lastName: Joi.string().min(2).max(30),
}).min(1);

export const sendVerificationSchema = Joi.object({
  lang: Joi.string().valid('es', 'en').default('es'),
});

export const confirmVerificationSchema = Joi.object({
  code: Joi.string().trim().pattern(/^\d{6}$/).required(),
});
