// NotFound page: themed 404 using the design system (no hardcoded grays)
import { useLocation, Link } from 'react-router-dom';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { siteConfig } from '@/config/site';

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    if (import.meta.env.DEV) {
      console.warn(
        '404 Error: User attempted to access non-existent route:',
        location.pathname
      );
    }
  }, [location.pathname]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-background px-4">
      <div className="text-center">
        <p className="text-sm font-medium text-primary mb-2">Error 404</p>
        <h1 className="text-4xl font-bold mb-4">Page not found</h1>
        <p className="text-xl text-muted-foreground mb-8">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <Button asChild size="lg">
          <Link to="/" aria-label={`Return to ${siteConfig.name} home`}>
            Return to Home
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
