import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { verifyRefreshToken, generateTokens } from '../utils/jwt.util';

const authService = new AuthService();

/**
 * Register a new user
 * POST /api/auth/register
 */
export async function register(req: Request, res: Response): Promise<void> {
  try {
    const { email, password, companyName } = req.body;

    // Validate required fields
    if (!email || !password) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Email and password are required',
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    const { user, tokens } = await authService.register({
      email,
      password,
      companyName,
    });

    // Don't send password hash to client
    const { passwordHash, ...userWithoutPassword } = user;

    res.status(201).json({
      user: userWithoutPassword,
      tokens,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Registration failed';
    
    res.status(400).json({
      error: {
        code: 'REGISTRATION_FAILED',
        message: errorMessage,
        timestamp: new Date().toISOString(),
      },
    });
  }
}

/**
 * Login user
 * POST /api/auth/login
 */
export async function login(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (!email || !password) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Email and password are required',
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    const { user, tokens } = await authService.login({ email, password });

    // Don't send password hash to client
    const { passwordHash, ...userWithoutPassword } = user;

    res.status(200).json({
      user: userWithoutPassword,
      tokens,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Login failed';
    
    res.status(401).json({
      error: {
        code: 'LOGIN_FAILED',
        message: errorMessage,
        timestamp: new Date().toISOString(),
      },
    });
  }
}

/**
 * Refresh access token
 * POST /api/auth/refresh
 */
export async function refresh(req: Request, res: Response): Promise<void> {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Refresh token is required',
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);

    // Verify user still exists
    const user = await authService.getUserById(decoded.userId);

    if (!user) {
      res.status(401).json({
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User not found',
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    // Generate new tokens
    const tokens = generateTokens({
      userId: user.id,
      email: user.email,
    });

    res.status(200).json({ tokens });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Token refresh failed';
    
    res.status(401).json({
      error: {
        code: 'REFRESH_FAILED',
        message: errorMessage,
        timestamp: new Date().toISOString(),
      },
    });
  }
}
