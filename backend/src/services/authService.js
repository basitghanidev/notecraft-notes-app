const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const env = require('../config/env');
const logger = require('../config/logger');
const userRepository = require('../repositories/userRepository');
const activityRepository = require('../repositories/activityRepository');
const {
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} = require('../errors/AppError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const AVATAR_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

/**
 * Strips sensitive fields and normalizes user payload.
 */
function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarColor: user.avatar_color || user.avatarColor || '#4f46e5',
    createdAt: user.created_at || user.createdAt,
    updatedAt: user.updated_at || user.updatedAt,
  };
}

/**
 * Signs a JWT for an authenticated user.
 */
function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

/**
 * Registers a new user account.
 */
async function register({ name, email, password }, ipAddress = null) {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (cleanName.length < 2 || cleanName.length > 120) {
    throw new BadRequestError('Name must be between 2 and 120 characters');
  }
  if (!EMAIL_REGEX.test(cleanEmail)) {
    throw new BadRequestError('Please provide a valid email address');
  }
  if (typeof password !== 'string' || password.length < 6) {
    throw new BadRequestError('Password must be at least 6 characters long');
  }

  const existing = await userRepository.findByEmail(cleanEmail);
  if (existing) {
    logger.warn({ email: cleanEmail }, 'Registration rejected: email already exists');
    throw new ConflictError('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const avatarColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
  const userId = uuidv4();

  const created = await userRepository.create({
    id: userId,
    name: cleanName,
    email: cleanEmail,
    passwordHash,
    avatarColor,
  });

  const user = sanitizeUser(created);
  const token = signToken(user);

  await activityRepository.record({
    userId: user.id,
    action: 'USER_REGISTERED',
    entityType: 'user',
    entityId: user.id,
    ipAddress,
  });

  logger.info({ userId: user.id, email: user.email }, 'New user registered');
  return { user, token };
}

/**
 * Authenticates a user by email and password.
 */
async function login({ email, password }, ipAddress = null) {
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!EMAIL_REGEX.test(cleanEmail) || typeof password !== 'string' || !password) {
    throw new BadRequestError('Email and password are required');
  }

  const existing = await userRepository.findByEmail(cleanEmail);
  if (!existing) {
    logger.warn({ email: cleanEmail }, 'Login failed: unknown email');
    throw new UnauthorizedError('Invalid email or password');
  }

  const passwordMatches = await bcrypt.compare(password, existing.password_hash);
  if (!passwordMatches) {
    logger.warn({ userId: existing.id }, 'Login failed: invalid password');
    throw new UnauthorizedError('Invalid email or password');
  }

  const user = sanitizeUser(existing);
  const token = signToken(user);

  await activityRepository.record({
    userId: user.id,
    action: 'USER_LOGGED_IN',
    entityType: 'user',
    entityId: user.id,
    ipAddress,
  });

  logger.info({ userId: user.id }, 'User logged in');
  return { user, token };
}

/**
 * Fetches current user profile and note summary statistics.
 */
async function getProfile(userId) {
  const userRow = await userRepository.findById(userId);
  if (!userRow) {
    throw new NotFoundError('User account not found');
  }

  const stats = await userRepository.getUserStats(userId);
  const recentActivity = await activityRepository.findRecentByUser(userId, 10);

  return {
    user: sanitizeUser(userRow),
    stats,
    recentActivity,
  };
}

/**
 * Updates user display profile fields.
 */
async function updateProfile(userId, { name, avatarColor }, ipAddress = null) {
  const updates = {};
  if (name !== undefined) {
    const cleanName = typeof name === 'string' ? name.trim() : '';
    if (cleanName.length < 2 || cleanName.length > 120) {
      throw new BadRequestError('Name must be between 2 and 120 characters');
    }
    updates.name = cleanName;
  }

  if (avatarColor !== undefined) {
    if (!/^#[0-9a-fA-F]{6}$/.test(String(avatarColor))) {
      throw new BadRequestError('Avatar color must be a valid 6-digit hex color');
    }
    updates.avatarColor = avatarColor;
  }

  const updated = await userRepository.updateProfile(userId, updates);
  if (!updated) {
    throw new NotFoundError('User account not found');
  }

  await activityRepository.record({
    userId,
    action: 'USER_PROFILE_UPDATED',
    entityType: 'user',
    entityId: userId,
    metadata: updates,
    ipAddress,
  });

  logger.info({ userId }, 'User profile updated');
  return sanitizeUser(updated);
}

/**
 * Records explicit user logout activity for auditing.
 */
async function logout(userId, ipAddress = null) {
  await activityRepository.record({
    userId,
    action: 'USER_LOGGED_OUT',
    entityType: 'user',
    entityId: userId,
    ipAddress,
  });
  logger.info({ userId }, 'User logged out');
}

module.exports = {
  sanitizeUser,
  signToken,
  register,
  login,
  getProfile,
  updateProfile,
  logout,
};
