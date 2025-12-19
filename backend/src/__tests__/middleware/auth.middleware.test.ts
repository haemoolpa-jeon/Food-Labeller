import { Request, Response, NextFunction } from 'express';
import { authenticateToken } from '../../middleware/auth.middleware';
import { generateTokens } from '../../utils/jwt.util';

describe('Authentication Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let nextFunction: NextFunction;

  beforeEach(() => {
    mockRequest = {
      headers: {},
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    nextFunction = jest.fn();
  });

  describe('authenticateToken', () => {
    it('should call next() with valid token', () => {
      const tokens = generateTokens({
        userId: 'test-user-id',
        email: 'test@example.com',
      });

      mockRequest.headers = {
        authorization: `Bearer ${tokens.accessToken}`,
      };

      authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
      expect(mockRequest.user).toBeDefined();
      expect(mockRequest.user?.userId).toBe('test-user-id');
      expect(mockRequest.user?.email).toBe('test@example.com');
    });

    it('should return 401 when no token is provided', () => {
      mockRequest.headers = {};

      authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'UNAUTHORIZED',
            message: 'Access token is required',
          }),
        })
      );
      expect(nextFunction).not.toHaveBeenCalled();
    });

    it('should return 401 when authorization header is malformed', () => {
      mockRequest.headers = {
        authorization: 'InvalidFormat',
      };

      authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'UNAUTHORIZED',
            message: 'Access token is required',
          }),
        })
      );
      expect(nextFunction).not.toHaveBeenCalled();
    });

    it('should return 401 with invalid token', () => {
      mockRequest.headers = {
        authorization: 'Bearer invalid.token.here',
      };

      authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'INVALID_TOKEN',
            message: 'Invalid or expired token',
          }),
        })
      );
      expect(nextFunction).not.toHaveBeenCalled();
    });

    it('should return 401 with expired token', () => {
      // Create a token with a secret that doesn't match
      const fakeToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJ0ZXN0IiwiZW1haWwiOiJ0ZXN0QGV4YW1wbGUuY29tIiwiaWF0IjoxNTE2MjM5MDIyLCJleHAiOjE1MTYyMzkwMjJ9.invalid';

      mockRequest.headers = {
        authorization: `Bearer ${fakeToken}`,
      };

      authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'INVALID_TOKEN',
          }),
        })
      );
      expect(nextFunction).not.toHaveBeenCalled();
    });

    it('should extract token from Bearer scheme correctly', () => {
      const tokens = generateTokens({
        userId: 'test-user-id',
        email: 'test@example.com',
      });

      mockRequest.headers = {
        authorization: `Bearer ${tokens.accessToken}`,
      };

      authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
      expect(mockRequest.user).toBeDefined();
    });
  });
});
