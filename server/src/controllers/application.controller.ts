import type { RequestHandler } from 'express';
import type {
  CreateApplicationInput,
  ListApplicationsQuery,
  UpdateApplicationInput,
} from '../schemas/application.schema.js';
import * as applicationService from '../services/application.service.js';
import { ApiError } from '../utils/ApiError.js';

function getAuthenticatedUserId(userId: string | undefined): string {
  if (!userId) {
    throw ApiError.unauthorized('Authentication required', 'UNAUTHORIZED');
  }
  return userId;
}

export const list: RequestHandler = async (req, res) => {
  const userId = getAuthenticatedUserId(req.userId);
  const query = req.validated?.query as ListApplicationsQuery;
  const result = await applicationService.listApplications(userId, query);
  res.status(200).json(result);
};

export const stats: RequestHandler = async (req, res) => {
  const userId = getAuthenticatedUserId(req.userId);
  const result = await applicationService.getApplicationStats(userId);
  res.status(200).json({ stats: result });
};

export const getById: RequestHandler = async (req, res) => {
  const userId = getAuthenticatedUserId(req.userId);
  const { id } = req.validated?.params as { id: string };
  const application = await applicationService.getApplicationById(userId, id);
  res.status(200).json({ application });
};

export const create: RequestHandler = async (req, res) => {
  const userId = getAuthenticatedUserId(req.userId);
  const input = req.validated?.body as CreateApplicationInput;
  const application = await applicationService.createApplication(userId, input);
  res.status(201).json({ application });
};

export const update: RequestHandler = async (req, res) => {
  const userId = getAuthenticatedUserId(req.userId);
  const { id } = req.validated?.params as { id: string };
  const input = req.validated?.body as UpdateApplicationInput;
  const application = await applicationService.updateApplication(userId, id, input);
  res.status(200).json({ application });
};

export const remove: RequestHandler = async (req, res) => {
  const userId = getAuthenticatedUserId(req.userId);
  const { id } = req.validated?.params as { id: string };
  await applicationService.deleteApplication(userId, id);
  res.status(204).send();
};
