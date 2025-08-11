// Vicin App Theme System - Main Export

import { colors, getCategoryColor } from './colors';
import { typography } from './typography';
import { spacing } from './spacing';

export const theme = {
  colors,
  typography,
  spacing,
  
  // Helper functions
  getCategoryColor,
  
  // Common shadow styles
  shadows: {
    small: {
      shadowColor: colors.shadow.light,
      shadowOffset: {
        width: 0,
        height: 1,
      },
      shadowOpacity: 1,
      shadowRadius: 2,
      elevation: 2,
    },
    medium: {
      shadowColor: colors.shadow.medium,
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 1,
      shadowRadius: 4,
      elevation: 4,
    },
    large: {
      shadowColor: colors.shadow.dark,
      shadowOffset: {
        width: 0,
        height: 4,
      },
      shadowOpacity: 1,
      shadowRadius: 8,
      elevation: 8,
    },
  },
};

export { colors, typography, spacing, getCategoryColor };
export default theme;
