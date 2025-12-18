import { NextFunction, Request, Response } from 'express';
import {
  InvalidCredentialsError,
  UserAlreadyExistsError,
  loginUser,
  registerUser,
} from '../services/auth.service';
import { createHttpError } from '../utils/httpError';

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password, name } = req.body;

    if (!email || !password) {
      return next(createHttpError('email and password are required', 400));
    }

    const user = await registerUser(email, password, name);
    res.status(201).json(user);
  } catch (error) {
    if (error instanceof UserAlreadyExistsError) {
      return next(createHttpError(error.message, 400));
    }
    next(error);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(createHttpError('email and password are required', 400));
    }

    const result = await loginUser(email, password);
    res.json(result);
  } catch (error) {
    if (error instanceof InvalidCredentialsError) {
      return next(createHttpError(error.message, 401));
    }
    next(error);
  }
}
