/**
 * siteConfig — single source of truth for site-wide settings: branding,
 * navigation, SEO, shipping, currency, and feature flags. Components read
 * from here instead of hardcoding values.
 */

import type { NavigationItem } from '@/types';

/**
 * Demo Credentials (for reviewers, QA, and portfolio review)
 *
 * The login page features a demo credentials bar just below the sign-in form.
 * Reviewers can click the copy icon to autofill the login form with these credentials:
 *   - Admin: admin@gmail.com / demo123456
 *   - User: user@gmail.com / demo123456
 *
 * Note: New user registration requires email confirmation. Demo accounts are
 * pre-verified for immediate access.
 *
 * Credentials are also copied to clipboard for convenience.
 */
export const siteConfig = {
  /** Key selling points shown on the home page and in the footer. */
  trust: {
    secureShoppingTitle: 'Secure Shopping',
    secureShoppingDesc: 'SSL Protected',
    fastDeliveryTitle: 'Fast Delivery',
    fastDeliveryDesc: '2-3 Business Days',
    returnsTitle: '30-Day Returns',
    returnsDesc: 'No Questions Asked',
    qualityTitle: 'Premium Quality',
    qualityDesc: 'Curated Selection',
  },

  // Branding and identity. `url`/`ogImage` are placeholders — set them to
  // the real domain before shipping.
  name: 'DE-Commerce',
  logoText: 'DE',
  logoImage: '', // Set to image URL to use image instead of text
  description:
    'Modern, fullstack e-commerce template built with React/Vite, TypeScript, Node.js, and Supabase/PostgreSQL. Feature-rich, customizable, and production-ready for rapid launches or developer use.',
  // whyChoose: Used for the 'Why Choose Us?' section on the home page
  whyChoose:
    'DE-Commerce offers a complete, modern full-stack foundation for your e-commerce venture. Its beautiful UI is built with React/Vite, TypeScript, and Tailwind CSS. The flexible and scalable backend architecture, powered by Node.js/Express and leveraging PostgreSQL with Supabase, ensures robust data management and seamless API interactions. This boilerplate is designed to empower rapid development, seamless customization, and efficient deployment.',
  url: 'https://your-domain.com',
  ogImage: 'https://your-domain.com/og-image.png',

  // Placeholder company/contact info consumed by the footer, About, and
  // Contact pages — swap for real details before shipping a real store.
  company: {
    name: 'DE-Commerce Team',
    email: 'contact@de-commerce.com',
    phone: '+1 (555) 123-4567',
    address: {
      street: '123 Business St',
      city: 'Tech City',
      state: 'CA',
      zip: '12345',
      country: 'USA',
    },
    social: {
      twitter: 'https://twitter.com/decommerce',
      facebook: 'https://facebook.com/decommerce',
      instagram: 'https://instagram.com/decommerce',
      linkedin: 'https://linkedin.com/company/decommerce',
      github: 'https://github.com/decommerce',
    },
    founded: '2025',
    mission:
      'Empowering businesses and developers to create stunning, high-performance e-commerce experiences that drive growth and delight customers.',
  },

  contact: {
    email: 'support@de-commerce.com',
    phone: '+1 (555) 123-4567',
    supportEmail: 'support@de-commerce.com',
    salesEmail: 'sales@de-commerce.com',
    address: {
      street: '123 Business St',
      city: 'Tech City',
      state: 'CA',
      zip: '12345',
      country: 'USA',
    },
    hours: {
      monday: '9:00 AM - 6:00 PM',
      tuesday: '9:00 AM - 6:00 PM',
      wednesday: '9:00 AM - 6:00 PM',
      thursday: '9:00 AM - 6:00 PM',
      friday: '9:00 AM - 6:00 PM',
      saturday: '10:00 AM - 4:00 PM',
      sunday: 'Closed',
    },
  },

  // Mirrors the HSL CSS variables in src/index.css.
  colors: {
    primary: {
      DEFAULT: 'hsl(var(--primary))',
      foreground: 'hsl(var(--primary-foreground))',
    },
    secondary: {
      DEFAULT: 'hsl(var(--secondary))',
      foreground: 'hsl(var(--secondary-foreground))',
    },
    accent: {
      DEFAULT: 'hsl(var(--accent))',
      foreground: 'hsl(var(--accent-foreground))',
    },
    destructive: {
      DEFAULT: 'hsl(var(--destructive))',
      foreground: 'hsl(var(--destructive-foreground))',
    },
    muted: {
      DEFAULT: 'hsl(var(--muted))',
      foreground: 'hsl(var(--muted-foreground))',
    },
    popover: {
      DEFAULT: 'hsl(var(--popover))',
      foreground: 'hsl(var(--popover-foreground))',
    },
    card: {
      DEFAULT: 'hsl(var(--card))',
      foreground: 'hsl(var(--card-foreground))',
    },
    border: 'hsl(var(--border))',
    input: 'hsl(var(--input))',
    ring: 'hsl(var(--ring))',
    background: 'hsl(var(--background))',
    foreground: 'hsl(var(--foreground))',
    success: {
      DEFAULT: 'hsl(var(--success))',
      foreground: 'hsl(var(--success-foreground))',
    },
    warning: {
      DEFAULT: 'hsl(var(--warning))',
      foreground: 'hsl(var(--warning-foreground))',
    },
    price: {
      DEFAULT: 'hsl(var(--price))',
      foreground: 'hsl(var(--price-foreground))',
    },
    sale: {
      DEFAULT: 'hsl(var(--sale))',
      foreground: 'hsl(var(--sale-foreground))',
    },
  },

  navigation: {
    main: [
      { name: 'Home', href: '/' },
      { name: 'Products', href: '/products' },
      { name: 'About', href: '/about' },
      { name: 'Contact', href: '/contact' },
      { name: 'Cart', href: '/cart' },
    ] as NavigationItem[],
    footer: [
      { name: 'About', href: '/about' },
      { name: 'Products', href: '/products' },
      { name: 'Contact', href: '/contact' },
      { name: 'Cart', href: '/cart' },
    ] as NavigationItem[],
  },

  // Feature flags. `false` means the UI for it does not exist yet — don't
  // advertise it as live.
  features: {
    auth: true,
    cart: true,
    wishlist: false,
    reviews: false,
    search: true,
    filters: true,
    pagination: true,
    socialLogin: false,
  },

  seo: {
    titleTemplate: '%s | DE-Commerce',
    defaultTitle: 'DE-Commerce - Modern Online Store',
    defaultDescription:
      'A modern, production-ready e-commerce boilerplate built with React, TypeScript, and Tailwind CSS. Perfect for building your next online store.',
    siteUrl: 'https://de-commerce.com',
    openGraph: {
      type: 'website',
      locale: 'en_US',
      url: 'https://de-commerce.com',
      siteName: 'DE-Commerce',
      images: [
        {
          url: 'https://de-commerce.com/og-image.png',
          width: 1200,
          height: 630,
          alt: 'DE-Commerce',
        },
      ],
    },
    twitter: {
      handle: '@decommerce',
      site: '@decommerce',
      cardType: 'summary_large_image',
    },
  },

  legal: {
    companyName: 'DE-Commerce Team',
    copyright: '© 2025 DE-Commerce. All rights reserved.',
    privacyPolicyUrl: '/privacy',
    termsOfServiceUrl: '/terms',
    shippingPolicyUrl: '/shipping',
    returnPolicyUrl: '/returns',
  },

  /**
   * Currency (D2: USD-only)
   *
   * The store prices and settles in US dollars. Formatting lives in
   * `lib/currency.ts` (`formatCurrency`) — the single money formatter.
   */
  currency: {
    code: 'USD',
    symbol: '$',
  },

  shipping: {
    freeShippingThreshold: 50,
    defaultShippingCost: 5.99,
    expressShippingCost: 15.99,
    internationalShippingCost: 25.99,
  },

  pagination: {
    productsPerPage: 12,
    maxPagesToShow: 5,
  },

  development: {
    enableDebugLogs: import.meta.env.DEV,
  },
} as const;

export type SiteConfig = typeof siteConfig;
