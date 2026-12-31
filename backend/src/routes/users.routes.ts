import { Router, Request, Response, NextFunction } from 'express';
import { body, validationResult } from 'express-validator';
import { verifySupabaseJWT } from '../middleware/supabase-jwt.js';
import { sendRouteError } from '../middleware/error-handler.js';
import { UserService } from '../services/user.service.js';

const router = Router();

const validateNameUpdate = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be 2-80 characters'),
];

const handleValidationErrors = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array(),
    });
    return;
  }
  next();
};

// @route   GET /api/users/me
// @desc    Get the authenticated user's profile (from public.users mirror)
// @access  Private
router.get('/me', verifySupabaseJWT, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }
    const user = await UserService.getCurrentUser(req.user.id);
    res.json({ success: true, data: user });
  } catch (error) {
    sendRouteError(res, error, 'Failed to load profile');
  }
});

// @route   PATCH /api/users/me
// @desc    Update the authenticated user's display name
// @access  Private
router.patch(
  '/me',
  verifySupabaseJWT,
  validateNameUpdate,
  handleValidationErrors,
  async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        res
          .status(401)
          .json({ success: false, error: 'Authentication required' });
        return;
      }
      const { name } = req.body as { name: string };
      const user = await UserService.updateName(req.user.id, name);
      res.json({
        success: true,
        data: user,
        message: 'Profile updated successfully',
      });
    } catch (error) {
      sendRouteError(res, error, 'Failed to update profile');
    }
  }
);

export default router;