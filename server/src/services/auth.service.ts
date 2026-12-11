import bcrypt from 'bcrypt';
import { signToken } from '../middleware/auth.js';
import { toPublicUser, User, type PublicUser } from '../models/User.js';
import type { LoginInput, RegisterInput } from '../schemas/auth.schema.js';
import { ApiError } from '../utils/ApiError.js';

// Precomputed dummy bcrypt hash so unknown-email logins still pay bcrypt comparison time.
const DUMMY_PASSWORD_HASH = '$2b$04$invalidhashusedfortimingprotection000000000000000000000';

export interface AuthResult {
  user: PublicUser;
  token: string;
}

export async function registerUserAccount(input: RegisterInput): Promise<AuthResult> {
  const existing = await User.exists({ email: input.email });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists', 'CONFLICT', {
      email: 'An account with this email already exists',
    });
  }

  const user = await User.create(input);
  const token = signToken(String(user._id));

  return {
    user: toPublicUser(user),
    token,
  };
}

export async function loginUserAccount(input: LoginInput): Promise<AuthResult> {
  const user = await User.findOne({ email: input.email }).select('+password');
  if (!user) {
    await bcrypt.compare(input.password, DUMMY_PASSWORD_HASH);
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await user.comparePassword(input.password);
  if (!isPasswordValid) {
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const token = signToken(String(user._id));
  return {
    user: toPublicUser(user),
    token,
  };
}

export async function getCurrentUser(userId: string): Promise<PublicUser> {
  const user = await User.findById(userId);
  if (!user) {
    throw ApiError.unauthorized('Authentication required', 'UNAUTHORIZED');
  }

  return toPublicUser(user);
}
