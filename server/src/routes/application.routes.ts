import { Router } from 'express';
import * as applicationController from '../controllers/application.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  applicationIdParamSchema,
  createApplicationBodySchema,
  listApplicationsQuerySchema,
  updateApplicationBodySchema,
} from '../schemas/application.schema.js';

export const applicationRouter = Router();

applicationRouter.use(requireAuth);

// Registered before /:id so "stats" is never treated as an application ObjectId.
applicationRouter.get('/stats', applicationController.stats);

applicationRouter.get(
  '/',
  validate({ query: listApplicationsQuerySchema }),
  applicationController.list,
);
applicationRouter.post(
  '/',
  validate({ body: createApplicationBodySchema }),
  applicationController.create,
);
applicationRouter.get(
  '/:id',
  validate({ params: applicationIdParamSchema }),
  applicationController.getById,
);
applicationRouter.patch(
  '/:id',
  validate({ params: applicationIdParamSchema, body: updateApplicationBodySchema }),
  applicationController.update,
);
applicationRouter.delete(
  '/:id',
  validate({ params: applicationIdParamSchema }),
  applicationController.remove,
);
