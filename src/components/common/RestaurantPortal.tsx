import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { getRestaurantConfig } from '../../config/restaurantConfig';
import { restaurantThemeStyle } from '../../config/restaurantTheme';

// Portals render outside the guest shell, so they must carry its palette with them.
export function createRestaurantPortal(children: ReactNode) {
  return createPortal(<div style={restaurantThemeStyle(getRestaurantConfig().theme)}>{children}</div>, document.body);
}
