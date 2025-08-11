// Vicin App Spacing System

export const spacing = {
  // Base spacing unit (4px)
  unit: 4,
  
  // Spacing scale
  xs: 4,    // 4px
  sm: 8,    // 8px
  md: 12,   // 12px
  lg: 16,   // 16px
  xl: 20,   // 20px
  '2xl': 24, // 24px
  '3xl': 32, // 32px
  '4xl': 40, // 40px
  '5xl': 48, // 48px
  '6xl': 64, // 64px
  
  // Common spacing patterns
  screen: {
    horizontal: 16,  // Standard screen padding
    vertical: 20,    // Standard screen padding
  },
  
  card: {
    padding: 16,     // Standard card padding
    margin: 12,      // Standard card margin
    radius: 12,      // Standard border radius
  },
  
  button: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    radius: 8,
  },
  
  input: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    radius: 8,
  },
  
  // Layout spacing
  section: 24,       // Space between major sections
  element: 16,       // Space between related elements
  component: 12,     // Space between components
  text: 8,          // Space between text elements
};

export default spacing;
