import { DEFAULT_THEME, type RestaurantTheme } from './restaurantTheme';

export interface RestaurantConfig {
  theme: RestaurantTheme;
  name: string;
  tagline: string;
  descriptor: string;
  menuTitle: string;
  menuSubtitle: string;
  menuFooterNote: string;
  heroDescription: string;
  phone: string;
  whatsapp: string;
  address: string;
  city: string;
  googleReviewUrl: string;
  instagramUrl: string;
  wifiNetwork: string;
  wifiPassword: string;
  openingHours: {
    lunch: string;
    dinner: string;
    days: string;
  };
  mapsUrl: string;
  logoUrl: string;
  coverImageUrl: string;
  instagramProfileUrl: string;
}

let cloudRestaurantConfig: RestaurantConfig | null = null;

export function setCloudRestaurantConfig(config: RestaurantConfig | null): void {
  cloudRestaurantConfig = config;
  if (config && typeof document !== 'undefined') document.title = config.name + (config.tagline ? ' — '+config.tagline : ' — Guest menu');
}

export function getRestaurantConfig(): RestaurantConfig {
  return cloudRestaurantConfig ?? restaurantConfig;
}

export const restaurantConfig: RestaurantConfig = {
  theme: { ...DEFAULT_THEME },
  name: "",
  tagline: "",
  descriptor: "",
  menuTitle: 'MENU',
  menuSubtitle: '',
  menuFooterNote: 'All prices are in Indian Rupees (₹). Taxes applicable as per government guidelines.',
  heroDescription: "",
  phone: '',
  whatsapp: '',
  address: '',
  city: '',
  googleReviewUrl: '',
  instagramUrl: '',
  wifiNetwork: '',
  wifiPassword: '',
  openingHours: {
    days: '',
    lunch: '',
    dinner: ''
  },
  mapsUrl: '',
  logoUrl: '',
  coverImageUrl: '',
  instagramProfileUrl: '',
};
