// Vicin App Color Palette - Minimal but Rich Design System

export const colors = {
  // Core Colors (90% of the app)
  primary: {
    background: '#FFFFFF',      // Pure White
    secondary: '#F8F9FA',       // Soft Gray
    surface: '#FFFFFF',         // Card backgrounds
  },
  
  text: {
    primary: '#1A1A1A',         // Deep Charcoal
    secondary: '#6B7280',       // Medium Gray
    tertiary: '#9CA3AF',        // Light Gray
  },
  
  border: {
    light: '#E5E7EB',           // Light Gray borders
    medium: '#D1D5DB',          // Medium borders
  },
  
  // Accent Colors (10% for interaction & categories)
  accent: {
    primary: '#2563EB',         // Deep Blue - buttons, links, active states
    success: '#059669',         // Forest Green - success messages, positive actions
    warning: '#D97706',         // Amber - warnings, important notices
    error: '#DC2626',           // Red - errors, delete actions
  },
  
  // Category Colors (Bento Grid - muted tones)
  categories: {
    food: '#FED7AA',            // Soft Orange - Food & Dining
    events: '#DBEAFE',          // Soft Blue - Events
    lostFound: '#E9D5FF',       // Soft Purple - Lost & Found
    help: '#D1FAE5',            // Soft Green - Help Needed
    freeStuff: '#FEF3C7',       // Soft Yellow - Free Stuff
    news: '#FCE7F3',            // Soft Pink - Local News
  },
  
  // Interactive States
  states: {
    pressed: 'rgba(37, 99, 235, 0.1)',     // Light blue overlay
    disabled: '#F3F4F6',                   // Light gray
    focus: '#2563EB',                      // Primary blue
  },
  
  // Shadows and Overlays
  shadow: {
    light: 'rgba(0, 0, 0, 0.05)',
    medium: 'rgba(0, 0, 0, 0.1)',
    dark: 'rgba(0, 0, 0, 0.15)',
  },
  
  overlay: {
    light: 'rgba(0, 0, 0, 0.3)',
    medium: 'rgba(0, 0, 0, 0.5)',
    dark: 'rgba(0, 0, 0, 0.7)',
  },
};

// Category color mapping for easy access
export const getCategoryColor = (category) => {
  const categoryMap = {
    'food-dining': colors.categories.food,
    'events': colors.categories.events,
    'lost-found': colors.categories.lostFound,
    'help-needed': colors.categories.help,
    'free-stuff': colors.categories.freeStuff,
    'local-news': colors.categories.news,
  };
  
  return categoryMap[category] || colors.categories.food;
};

export default colors;
