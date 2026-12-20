export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  isMaharajaSpecial?: boolean;
  isVegetarian?: boolean;
  spicinessLevel?: 1 | 2 | 3;
  tags?: string[];
  portionLabel?: string;
  tasteNote?: string;
  imageUrl?: string;
  isPopular?: boolean;
  isTodaysSpecial?: boolean;
}

export interface MenuCategory {
  id: string;
  name: string;
  subtitle: string;
  imageUrl?: string;
}

