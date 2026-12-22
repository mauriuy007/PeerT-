import Joi from 'joi';

export const createDestinationSchema = Joi.object({
  city: Joi.string().required(),
  country: Joi.string().required(),
  countryCode: Joi.string().length(2).uppercase().required(),
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
  timezone: Joi.string().required(),
});

export const updateDestinationSchema = Joi.object({
  city: Joi.string(),
  country: Joi.string(),
  countryCode: Joi.string().length(2).uppercase(),
  latitude: Joi.number().min(-90).max(90),
  longitude: Joi.number().min(-180).max(180),
  timezone: Joi.string(),
}).min(1);

// Shared by search and from-place: the client sends the same session token on
// every keystroke of one search and on the final pick (Places session billing).
const placesOptions = {
  lang: Joi.string().pattern(/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/),
  sessionToken: Joi.string().pattern(/^[A-Za-z0-9_-]{1,36}$/),
};

export const searchDestinationsSchema = Joi.object({
  query: Joi.string().trim().min(2).max(100).required(),
  ...placesOptions,
});

export const fromPlaceSchema = Joi.object({
  placeId: Joi.string().pattern(/^[A-Za-z0-9_-]{1,300}$/).required(),
  ...placesOptions,
});
