/**
 * Backend type surface — thin re-export of the shared declarations.
 *
 * The single source of truth lives in /shared/types.d.ts and is imported
 * type-only (no runtime import, no emitted JS, no build step).
 */
export type {
  User,
  UserRole,
  Product,
  CartItem,
  Cart,
  CartStatus,
  OrderItem,
  Order,
  OrderStatus,
  NavigationItem,
  AuthState,
  ValidationError,
  ApiResponse,
  PaginatedResponse,
  LoginCredentials,
  RegisterCredentials,
  AuthResponse,
  CreateCheckoutSessionRequest,
  CheckoutSession,
} from '../../../shared/types.js';
