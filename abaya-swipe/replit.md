# Abaya Swipe

A full-featured mobile app for discovering abayas using a Tinder/Bumble-style swipe interface.

## Features

### Core Functionality
- **Swipe Interface**: Smooth card-based swiping with animations
- **Abaya Catalog**: 12 curated abayas with images, prices, fabrics, brands, and details
- **Like System**: Save favorite abayas locally with AsyncStorage
- **Detail View**: Full-screen images and complete product information
- **Filters**: Filter by color, style, and price range

### Advanced Features
- **AI Recommendations**: Machine learning system that learns user preferences based on swipes
- **Trend Analysis**: Predicts trending and fading design styles using swipe data
- **Weather Integration**: Morning notifications with abaya recommendations based on weather
- **User Insights**: Profile showing favorite colors, styles, brands, and swipe statistics

## Tech Stack

- **Framework**: React Native with Expo
- **Navigation**: React Navigation (Stack + Bottom Tabs)
- **Swipe Library**: react-native-deck-swiper
- **Storage**: AsyncStorage for local data persistence
- **Notifications**: expo-notifications
- **UI Theme**: Modern black, white, and gold color scheme

## Project Structure

```
abaya-swipe/
├── src/
│   ├── screens/         # Main app screens
│   │   ├── SwipeScreen.tsx
│   │   ├── LikedScreen.tsx
│   │   ├── DetailScreen.tsx
│   │   ├── FiltersScreen.tsx
│   │   └── ProfileScreen.tsx
│   ├── components/      # Reusable components
│   │   └── AbayaCard.tsx
│   ├── services/        # Business logic
│   │   ├── storageService.ts
│   │   ├── aiRecommendationService.ts
│   │   ├── trendAnalysisService.ts
│   │   ├── weatherService.ts
│   │   └── notificationService.ts
│   ├── data/           # Mock data
│   │   └── abayaData.ts
│   ├── types/          # TypeScript types
│   │   └── index.ts
│   └── navigation/     # Navigation setup
│       └── AppNavigator.tsx
├── App.tsx            # Entry point
└── package.json
```

## Running the App

The app runs on Expo web at port 5000. Use the Expo Go app on your phone to test the mobile version.

## Key Services

### AI Recommendation Service
- Learns user preferences from swipe behavior
- Scores abayas based on liked colors, styles, brands, and price ranges
- Sorts catalog by recommendation score

### Trend Analysis Service
- Tracks swipe history over time
- Identifies rising, falling, and stable trends
- Provides insights into popular styles

### Weather Service
- Integrates with weather API (or uses mock data)
- Recommends appropriate abaya fabrics based on temperature
- Powers daily morning notifications

## Data Model

- **Abaya**: Product with images, price, fabric, color, style, brand, description
- **User Preferences**: Aggregated data on liked colors, styles, brands
- **Swipe Data**: Historical record of all swipes with timestamps
- **Trends**: Analysis of style popularity over time
