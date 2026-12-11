import type { RequestHandler } from 'express';
import type { LoginInput, RegisterInput } from '../schemas/auth.schema.js';
import * as authService from '../services/auth.service.js';
import { ApiError } from '../utils/ApiError.js';

export const register: RequestHandler = async (req, res) => {
  const input = req.validated?.body as RegisterInput;
  const result = await authService.registerUserAccount(input);
  res.status(201).json(result);
};

export const login: RequestHandler = async (req, res) => {
  const input = req.validated?.body as LoginInput;
  const result = await authService.loginUserAccount(input);
  res.status(200).json(result);
};

export const me: RequestHandler = async (req, res) => {
  if (!req.userId) {
    throw ApiError.unauthorized('Authentication required', 'UNAUTHORIZED');
  }
  const user = await authService.getCurrentUser(req.userId);
  res.status(200).json({ user });
};
