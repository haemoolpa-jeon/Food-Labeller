import { PrismaClient, User } from '@prisma/client';
import { hashPassword, comparePassword } from '../utils/password.util';
import { generateTokens } from '../utils/jwt.util';
import {
  isValidEmail,
  isValidPassword,
  getPasswordValidationError,
} from '../utils/validation.util';
import { AuthToken, RegisterInput, LoginInput } from '../types/auth.types';

const prisma = new PrismaClient();

export class AuthService {
  /**
   * Register a new user
   */
  async register(input: RegisterInput): Promise<{ user: User; tokens: AuthToken }> {
    const { email, password, companyName } = input;

    // Validate email format
    if (!isValidEmail(email)) {
      throw new Error('Invalid email format');
    }

    // Validate password complexity
    if (!isValidPassword(password)) {
      const error = getPasswordValidationError(password);
      throw new Error(error || 'Invalid password');
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        companyName,
      },
    });

    // Generate tokens
    const tokens = generateTokens({
      userId: user.id,
      email: user.email,
    });

    return { user, tokens };
  }

  /**
   * Login user with credentials
   */
  async login(input: LoginInput): Promise<{ user: User; tokens: AuthToken }> {
    const { email, password } = input;

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Verify password
    const isPasswordValid = await comparePassword(password, user.passwordHash);

    if (!isPasswordValid) {
      throw new Error('Invalid credentials');
    }

    // Generate tokens
    const tokens = generateTokens({
      userId: user.id,
      email: user.email,
    });

    return { user, tokens };
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { id: userId },
    });
  }
}
