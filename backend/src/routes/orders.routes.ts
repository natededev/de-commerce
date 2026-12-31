import { Router, Request, Response, NextFunction } from 'express';
import { body, param, validationResult } from 'express-validator';
import { verifySupabaseJWT } from '../middleware/supabase-jwt.js';
import { sendRouteError } from '../middleware/error-handler.js';
import { OrderService } from '../services/order.service.js';

const router = Router();

const validateShippingAddress = [
  body('fullName')
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Full name is required (2-80 characters)'),
  body('street')
    .trim()
    .isLength({ min: 5, max: 120 })
    .withMessage('Street address is required'),
  body('city')
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('City is required'),
  body('zip')
    .trim()
    .isLength({ min: 3, max: 12 })
    .withMessage('ZIP / postal code is required'),
  body('country')
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('Country is required'),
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

// @route   POST /api/orders
// @desc    Place an order from the user's active cart
//          (totals recomputed server-side, stock decremented, cart converted)
// @access  Private
router.post(
  '/',
  verifySupabaseJWT,
  validateShippingAddress,
  handleValidationErrors,
  async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        res
          .status(401)
          .json({ success: false, error: 'Authentication required' });
        return;
      }
      const { fullName, street, city, zip, country } = req.body as Record<
        string,
        string
      >;
      const order = await OrderService.placeOrder(req.user.id, {
        fullName,
        street,
        city,
        zip,
        country,
      });
      res.status(201).json({
        success: true,
        data: order,
        message: 'Order placed successfully',
      });
    } catch (error) {
      sendRouteError(res, error, 'Failed to place order');
    }
  }
);

// @route   GET /api/orders/:id
// @desc    Get one of the user's orders (ownership enforced in query)
// @access  Private
router.get(
  '/:id',
  verifySupabaseJWT,
  param('id').isUUID().withMessage('Invalid order id'),
  handleValidationErrors,
  async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        res
          .status(401)
          .json({ success: false, error: 'Authentication required' });
        return;
      }
      const order = await OrderService.getOrder(req.user.id, req.params.id);
      res.json({ success: true, data: order });
    } catch (error) {
      sendRouteError(res, error, 'Failed to fetch order');
    }
  }
);

export default router;