# Vicin App - Hyper-Local Utility Platform

A React Native mobile app built with Expo, featuring a hyper-local utility platform concept with a focus on location-based content within 5 miles of users.

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- Expo Go app on your mobile device
- Your computer and phone on the same WiFi network

### Installation & Running

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the development server:**
   ```bash
   npm start
   ```

3. **Test on your phone:**
   - Open Expo Go app
   - Scan the QR code from your terminal
   - The app will load on your device

## 📱 Current Features

### ✅ Completed
- **Project Setup**: Expo SDK 53 with React Native
- **Design System**: Color palette, typography, and spacing tokens
- **Button Component**: Fully featured with multiple variants, sizes, and states
- **Development Environment**: Hot reload and debugging setup
- **Interactive Demo**: Working app showcasing all components

### 🎨 Design System
- **Colors**: Primary (#3B82F6), Secondary (#10B981), Error (#EF4444), Warning (#F59E0B)
- **Typography**: Consistent font sizes and weights
- **Spacing**: 4px base unit system
- **Components**: Reusable, accessible UI components

### 🧩 Components

#### Button Component
- **Variants**: Primary, Secondary, Outline, Ghost
- **Sizes**: Small (32px), Medium (44px), Large (52px)
- **States**: Normal, Disabled, Pressed
- **Features**: Touch feedback, accessibility support, alert interactions

## 🛠 Development

### Project Structure
```
src/
├── components/          # Reusable UI components
│   ├── Button.js       # Button component
│   └── index.js        # Component exports
├── theme/              # Design system tokens
│   ├── colors.js       # Color palette
│   ├── typography.js   # Font styles
│   ├── spacing.js      # Spacing values
│   └── index.js        # Theme exports
├── screens/            # App screens (future)
├── navigation/         # Navigation setup (future)
├── services/           # API services (future)
├── stores/             # State management (future)
└── utils/              # Utility functions (future)
```

## 🎯 Core App Concept

### Hyper-Local Platform Features
- **Location-Based Content**: Information within 5 miles of user location
- **Bento Grid Layout**: Non-infinite scroll, card-based feed design
- **Minimal User Interaction**: Focus on content consumption
- **Community Features**: Comments, sharing, and reporting capabilities

### Upcoming Components
- **PostCard**: For displaying local posts in the feed
- **BentoGrid**: Custom grid layout component for the main feed
- **LocationPicker**: For setting and managing user location
- **FilterBar**: For filtering content by category/type
- **CommentSheet**: Bottom sheet for post interactions

### Technical Roadmap
- [ ] Navigation system (React Navigation)
- [ ] State management (Zustand)
- [ ] Location services integration
- [ ] API service layer for local content
- [ ] Local data persistence
- [ ] Push notifications for nearby activity
- [ ] Content moderation and reporting system

## 🧪 Testing

The app includes interactive button testing:
- Tap any button to see an alert with the button type
- Test different variants (Primary, Secondary, Outline, Ghost)
- Test different sizes (Small, Medium, Large)
- Verify disabled state behavior
- Check touch feedback and accessibility

## 📚 Documentation

- **Design System**: Consistent theming across the app
- **Component Library**: Reusable UI components with proper props
- **Code Comments**: Inline documentation for complex logic

## 🔧 Configuration

- **Expo SDK**: 53.0.0
- **React**: 19.0.0
- **React Native**: 0.79.5
- **Navigation**: React Navigation (planned)
- **State Management**: Zustand (planned)

## 🎨 Design Philosophy

The app follows a clean, minimal design approach:
- **Accessibility First**: All components support screen readers and touch accessibility
- **Consistent Spacing**: 4px base unit system for predictable layouts
- **Color Psychology**: Blue for primary actions, green for positive feedback
- **Touch Targets**: Minimum 44px height for all interactive elements

---

**Status**: Foundation complete with working Button component and design system. Ready to build PostCard component and implement the bento grid layout for hyper-local content display.
