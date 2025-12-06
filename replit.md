# Abaya Swipe - Mobile E-commerce Discovery App

## Overview

Abaya Swipe is a React Native mobile application that provides a Tinder-style swipe interface for discovering and browsing abayas (traditional Islamic garments). The app uses machine learning to learn user preferences, analyze fashion trends, and provide personalized recommendations. It includes weather-based notifications, comprehensive filtering, and a complete user profile with insights.

**Core Purpose**: Enable users to discover abayas through an engaging swipe interface while providing intelligent recommendations based on their preferences and behavior patterns.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React Native with Expo SDK 54
- **Rationale**: Expo provides rapid development for iOS and Android with minimal native configuration
- **Key Features**: Uses Expo's new architecture for improved performance
- **Cross-platform**: Targets iOS, Android, and Web with shared codebase

**Navigation Structure**: Hybrid navigation using React Navigation v7
- **Bottom Tabs**: Primary navigation for main app sections (Swipe, Liked, Profile)
- **Stack Navigator**: Modal-style screens for detail views and filters
- **Design Choice**: Combines persistent tab bar with contextual stack navigation for optimal UX

**UI Components**:
- **Swipe Interface**: Uses `react-native-deck-swiper` for card-based swiping
- **Animations**: Leverages `react-native-reanimated` for smooth, performant animations
- **Gestures**: Implements `react-native-gesture-handler` for native gesture recognition
- **Theme**: Black, white, and gold color scheme for elegant aesthetic

**State Management**: Local component state with React hooks
- **Rationale**: App complexity doesn't warrant global state management (Redux/MobX)
- **Data Flow**: Props drilling and callback pattern for parent-child communication
- **Screen State**: Individual screens manage their own state, shared via navigation params

### Data Layer Architecture

**Local Storage**: AsyncStorage for persistent data
- **Liked Abayas**: Stores user's favorited items locally
- **User Preferences**: Tracks color, style, and brand preferences with frequency counts
- **Swipe History**: Maintains complete swipe log with timestamps for trend analysis
- **Data Structure**: JSON serialization for complex objects

**Mock Data**: Static abaya catalog (`abayaData.ts`)
- **Current Approach**: 12 hardcoded abayas with full metadata
- **Design Decision**: No backend initially - allows rapid prototyping and offline functionality
- **Future Migration Path**: Data structure designed to easily integrate with REST API or GraphQL

**Filtering System**: Client-side filtering with preference-based sorting
- **Filter Criteria**: Color, style, and price range
- **AI Layer**: Results sorted by recommendation score before display
- **Performance**: Acceptable for small dataset; would need optimization for larger catalogs

### Service Layer Architecture

**AI Recommendation Service** (`aiRecommendationService.ts`)
- **Algorithm**: Weighted scoring system based on user behavior
- **Weights**: Color (40%), Style (35%), Brand (15%), Price (10%)
- **Learning**: Continuously updates preferences based on swipe patterns
- **Cold Start**: Returns neutral scores (0.5) for new users with no history

**Trend Analysis Service** (`trendAnalysisService.ts`)
- **Time Windows**: Analyzes swipes across 1-day, 3-day, and 7-day periods
- **Trend Detection**: Compares recent vs. historical like rates to identify rising/falling styles
- **Weighting**: More recent swipes weighted 3x compared to older swipes
- **Minimum Data**: Requires 10+ swipes before generating trend insights

**Weather Integration Service** (`weatherService.ts`)
- **API**: OpenWeatherMap REST API integration
- **Graceful Degradation**: Falls back to mock data if API key missing or request fails
- **Temperature-Based**: Provides fabric recommendations based on current weather
- **Geo-location**: Requires latitude/longitude (to be integrated with device location)

**Notification Service** (`notificationService.ts`)
- **Platform**: Expo Notifications API
- **Schedule**: Daily morning notifications at 8 AM
- **Content**: Weather-based abaya recommendations
- **Permissions**: Requests native notification permissions on iOS/Android
- **Channels**: Creates Android notification channel for proper delivery

**Storage Service** (`storageService.ts`)
- **Abstraction Layer**: Wraps AsyncStorage with typed methods
- **Error Handling**: Catches and logs storage errors, returns safe defaults
- **Data Types**: Manages three key storage buckets (liked, preferences, history)
- **CRUD Operations**: Complete create, read, update, delete for all data types

### Screen Architecture

**Screen Components**: Five primary screens with specific responsibilities
- **SwipeScreen**: Main swipe interface with AI-sorted recommendations
- **LikedScreen**: Grid view of saved abayas with remove functionality
- **ProfileScreen**: User insights, trend data, and notification settings
- **DetailScreen**: Full-screen abaya details with image carousel
- **FiltersScreen**: Multi-select filters for colors, styles, and price ranges

**Navigation Patterns**:
- **Tab Switching**: Bottom tabs for Swipe ↔ Liked ↔ Profile
- **Modal Presentation**: Stack navigation for Detail and Filters screens
- **Data Passing**: Route params for abaya objects and filter state
- **Refresh Pattern**: `useFocusEffect` hook reloads data when screens come into focus

## External Dependencies

### Third-Party Services

**OpenWeatherMap API**
- **Purpose**: Real-time weather data for recommendation engine
- **Authentication**: API key via environment variable `EXPO_PUBLIC_WEATHER_API_KEY`
- **Endpoints**: Current weather by geolocation (lat/lon)
- **Fallback**: Mock weather data when API unavailable

### NPM Packages

**Core Framework**:
- `expo` (~54.0.27): Development platform and SDK
- `react-native` (0.81.5): Mobile framework
- `react` (19.1.0): UI library

**Navigation**:
- `@react-navigation/native` (^7.1.24): Navigation framework
- `@react-navigation/native-stack` (^7.8.5): Stack navigator
- `@react-navigation/bottom-tabs` (^7.8.11): Tab navigator
- `react-native-screens` (^4.18.0): Native screen optimization
- `react-native-safe-area-context` (^5.6.2): Safe area handling

**UI & Interactions**:
- `react-native-deck-swiper` (^2.0.19): Card swipe component
- `react-native-gesture-handler` (^2.29.1): Gesture system
- `react-native-reanimated` (^4.2.0): Animation library

**Device & Notifications**:
- `expo-notifications` (^0.32.14): Push notification system
- `expo-device` (^8.0.10): Device information
- `expo-constants` (^18.0.11): App constants and config

**Storage & Network**:
- `@react-native-async-storage/async-storage` (^2.2.0): Persistent storage
- `axios` (^1.13.2): HTTP client for weather API

### Platform Requirements

**iOS**: iOS 13.4+ (implied by React Native 0.81.5)
**Android**: API level 21+ (Android 5.0+) with notification permissions
**Node.js**: Compatible with Expo SDK 54

### Asset Dependencies

**Image Sources**: Unsplash URLs for abaya product images
- **Current Setup**: Hardcoded image URLs in `abayaData.ts`
- **Limitation**: Requires internet connectivity; no local caching
- **Production Consideration**: Would need CDN or local asset storage