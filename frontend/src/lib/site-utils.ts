import { siteConfig } from '@/config/site';

export const formatAddress = (
  address: typeof siteConfig.contact.address
): string => {
  return `${address.street}, ${address.city}, ${address.state} ${address.zip}, ${address.country}`;
};

export const formatFullAddress = (): string => {
  return formatAddress(siteConfig.contact.address);
};

export const formatPhone = (phone: string): string => {
  return phone;
};

export const getContactInfo = () => {
  return {
    email: siteConfig.contact.email,
    phone: siteConfig.contact.phone,
    supportEmail: siteConfig.contact.supportEmail,
    salesEmail: siteConfig.contact.salesEmail,
    address: formatFullAddress(),
    hours: siteConfig.contact.hours,
  };
};

export const getCompanyInfo = () => {
  return {
    name: siteConfig.company.name,
    email: siteConfig.company.email,
    phone: siteConfig.company.phone,
    address: formatAddress(siteConfig.company.address),
    social: siteConfig.company.social,
  };
};

export const getMainNavigation = () => siteConfig.navigation.main;
export const getFooterNavigation = () => siteConfig.navigation.footer;

export const getPageTitle = (title?: string): string => {
  if (!title) return siteConfig.seo.defaultTitle;
  return siteConfig.seo.titleTemplate.replace('%s', title);
};

export const getPageDescription = (description?: string): string => {
  return description || siteConfig.seo.defaultDescription;
};

export const getCopyright = (): string => {
  const currentYear = new Date().getFullYear();
  return siteConfig.legal.copyright.replace('2024', currentYear.toString());
};

export const isFeatureEnabled = (
  feature: keyof typeof siteConfig.features
): boolean => {
  return siteConfig.features[feature];
};

export const calculateShipping = (subtotal: number): number => {
  if (subtotal >= siteConfig.shipping.freeShippingThreshold) {
    return 0;
  }
  return siteConfig.shipping.defaultShippingCost;
};

export const getProductsPerPage = (): number => {
  return siteConfig.pagination.productsPerPage;
};

export const getMaxPagesToShow = (): number => {
  return siteConfig.pagination.maxPagesToShow;
};
