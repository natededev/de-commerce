import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ShoppingCart,
  User,
  Menu,
  Search,
  ChevronDown,
  LogOut,
  Settings,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { useCart } from '@/features/cart/hooks/use-cart';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { siteConfig } from '@/config/site';
import { getMainNavigation } from '@/lib/site-utils';

export const Header: React.FC = () => {
  const { getItemCount } = useCart();
  const { user, logout } = useAuth();
  const location = useLocation();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [isSearchFocused, setIsSearchFocused] = React.useState(false);

  const cartItemCount = getItemCount();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = React.useState('');

  // Header search submits to /products?q=… so results are shareable and the
  // products page stays the single place that runs searches.
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    navigate(`/products?q=${encodeURIComponent(q)}`);
    setSearchQuery('');
  };

  // Close the mobile menu with Escape and return focus to its toggle button.
  const mobileMenuButtonRef = React.useRef<HTMLButtonElement>(null);
  const mobileMenuId = 'mobile-navigation-menu';

  React.useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMobileMenuOpen(false);
        mobileMenuButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isMobileMenuOpen]);

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/90">
      <div className="bg-primary text-primary-foreground py-2">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center space-x-4">
              <span>
                Free shipping on orders over $
                {siteConfig.shipping.freeShippingThreshold}
              </span>
              <span>•</span>
              <span>30-day returns</span>
            </div>
            <div className="hidden md:flex items-center space-x-4">
              <a
                href={`tel:${siteConfig.contact.phone}`}
                className="hover:underline"
                aria-label={`Phone: ${siteConfig.contact.phone}`}
              >
                {siteConfig.contact.phone}
              </a>
              <span>•</span>
              <a
                href={`mailto:${siteConfig.contact.email}`}
                className="hover:underline"
                aria-label={`Email: ${siteConfig.contact.email}`}
              >
                {siteConfig.contact.email}
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4">
        <div className="flex h-20 items-center justify-between">
          <Link
            to="/"
            className="flex items-center space-x-3 group mr-4 md:mr-6 lg:mr-8"
            aria-label="Go to homepage"
          >
            <div className="relative">
              {siteConfig.logoImage ? (
                <img
                  src={siteConfig.logoImage}
                  alt={siteConfig.name + ' logo'}
                  className="h-10 w-10 rounded-xl object-cover shadow-lg"
                />
              ) : (
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center text-primary-foreground font-bold text-lg shadow-lg text-logo">
                  {siteConfig.logoText}
                </div>
              )}
              <div className="absolute -bottom-1 -right-1 h-4 w-4 bg-accent rounded-full border-2 border-background"></div>
            </div>
            <div className="flex flex-col">
              <span className="text-xl sm:text-2xl font-bold tracking-tight">
                {siteConfig.name}
              </span>
              <span className="text-xs text-muted-foreground -mt-1 hidden sm:block">
                Premium Lifestyle
              </span>
            </div>
          </Link>

          <nav
            className="hidden lg:flex items-center space-x-8"
            aria-label="Main navigation"
          >
            {getMainNavigation().map(item => {
              // Highlight parent link for subpages (e.g., /products/123 keeps Products active)
              const isActive = location.pathname === item.href || (item.href !== '/' && location.pathname.startsWith(item.href));
              return (
                <div key={item.href} className="relative group">
                  <Link
                    to={item.href}
                    className={`text-sm font-medium transition-colors flex items-center space-x-1 py-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2
                      ${isActive ? 'text-primary font-bold underline underline-offset-4 bg-accent/30' : 'text-muted-foreground hover:text-primary hover:bg-accent/10'}`}
                    tabIndex={0}
                    {...(isActive ? { 'aria-current': 'page' } : {})}
                  >
                    <span>{item.name}</span>
                    {item.name === 'Products' && (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </Link>
                  {item.name === 'Products' && (
                    <div className="absolute top-full left-0 mt-2 w-64 bg-popover border rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                      <div className="p-4 space-y-2">
                        <Link
                          to="/products"
                          className="block text-sm hover:text-primary transition-colors"
                          aria-label="All Products"
                        >
                          All Products
                        </Link>
                        <Link
                          to="/products?category=furniture"
                          className="block text-sm hover:text-primary transition-colors"
                          aria-label="Furniture Products"
                        >
                          Furniture
                        </Link>
                        <Link
                          to="/products?category=decor"
                          className="block text-sm hover:text-primary transition-colors"
                          aria-label="Home Decor Products"
                        >
                          Home Decor
                        </Link>
                        <Link
                          to="/products?category=kitchen"
                          className="block text-sm hover:text-primary transition-colors"
                          aria-label="Kitchen and Dining Products"
                        >
                          Kitchen & Dining
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 max-w-lg mx-8"
          >
            <div
              className={`relative w-full transition-all duration-200 ${isSearchFocused ? 'scale-105' : ''}`}
            >
          <Input
            id="header-search-desktop"
            name="search"
            type="search"
            placeholder="Search for premium products..."
            className="w-full pl-12 pr-4 h-12 rounded-full border-2 transition-colors"
            aria-label="Search products"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
          />
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            </div>
          </form>

          <div className="flex items-center space-x-2">
            <Link to="/cart" className="relative" aria-label="View cart">
              <Button variant="ghost" size="icon" aria-label="View cart">
                <ShoppingCart className="h-5 w-5" />
                {cartItemCount > 0 && (
                  <Badge
                    variant="destructive"
                    className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 text-xs font-medium"
                  >
                    {cartItemCount}
                  </Badge>
                )}
              </Button>
              {/* Announce cart count changes to screen readers */}
              <span className="sr-only" aria-live="polite" aria-atomic="true">
                {cartItemCount === 0
                  ? 'Cart is empty'
                  : `${cartItemCount} ${cartItemCount === 1 ? 'item' : 'items'} in cart`}
              </span>
            </Link>
            {/* User menu: Radix DropdownMenu for keyboard + screen-reader a11y */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="User menu">
                    <User className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel>{user.name}</DropdownMenuLabel>
                  <DropdownMenuItem onSelect={() => navigate('/settings')}>
                    <Settings className="h-4 w-4 mr-2" />
                    Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onSelect={() => logout()}
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link to="/login" aria-label="Sign in">
                <Button variant="ghost" className="hidden sm:flex">
                  Sign In
                </Button>
              </Link>
            )}
            <Button
              ref={mobileMenuButtonRef}
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMobileMenuOpen}
              aria-controls={mobileMenuId}
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div
            id={mobileMenuId}
            className="lg:hidden border-t py-6 bg-background/95 backdrop-blur"
          >
            <nav
              className="flex flex-col space-y-3 mb-6"
              aria-label="Mobile navigation"
            >
              {getMainNavigation().map(item => (
                <Link
                  key={item.href}
                  to={item.href}
                  className="text-base font-medium text-muted-foreground transition-colors hover:text-primary py-3 px-2 rounded-lg hover:bg-muted/50"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {item.name}
                </Link>
              ))}
            </nav>
            <div className="space-y-4">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Input
                  id="header-search-mobile"
                  name="search"
                  type="search"
                  placeholder="Search for premium products..."
                  className="w-full pl-12 pr-4 h-12 rounded-full border-2 transition-colors"
                  aria-label="Search products"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
                <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              </form>

              {!user && (
                <div className="flex flex-col space-y-2">
                  <Link
                    to="/login"
                    aria-label="Sign in"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <Button className="w-full">Sign In</Button>
                  </Link>
                  <Link
                    to="/register"
                    aria-label="Create account"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <Button variant="outline" className="w-full">
                      Create Account
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
