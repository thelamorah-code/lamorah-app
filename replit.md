# THE LAMORAH - Mobile Abaya Discovery App

## Overview

THE LAMORAH is a React Native mobile application that provides a Tinder-style swipe interface for discovering and browsing abayas (traditional Islamic garments). The app features elegant black and gold branding, personalized recommendations, weather-based notifications, and UAE emirate-based location settings.

**Core Purpose**: Enable users to discover abayas through an engaging swipe interface with THE LAMORAH's signature luxury aesthetic.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes (December 2025)

### Complete Brand Redesign
- Rebranded from "Abaya Swipe" to "THE LAMORAH"
- New tagline: "Meet Your Abaya."
- Black, white, and gold color scheme throughout
- Elegant minimal design with light font weights

### New Onboarding Flow
- **SplashScreen**: Animated THE LAMORAH logo (2.5s auto-transition)
- **LoginScreen**: Facebook/phone/email login options with terms links
- **OtpScreen**: 6-digit email OTP verification with resend countdown
- **EmirateSelectionScreen**: 7 UAE emirates + Al Ain selection

### Email OTP Authentication (December 2025)
- Email login now uses OTP instead of password
- Backend endpoints: /auth/send-email-otp, /auth/verify-email-otp
- OTP expires after 10 minutes, can only be used once
- Auto-creates user on first login

### Updated Main App
- **SwipeScreen**: Swipe right (like for AI), swipe left (reject), deliberate save via heart icon
- **SavedScreen**: Tabs for Saved (wishlist) and Rejected (48-hour temporary pool)
- **ProfileScreen**: Emirate change, notification toggle, stats, logout
- **DetailScreen**: Gift, Buy, and Custom Size modals

### Swipe Logic Redesign (December 2025)
- **Swipe Right**: Like for AI learning only (does NOT auto-save)
- **Swipe Left**: Reject for AI learning + stores in 48-hour temporary pool
- **Heart Icon**: Deliberate save action (goes to Saved/Wishlist, does NOT trigger swipe)
- **Refresh Icon (↻)**: Reshuffles feed (does NOT undo swipes)
- **Rejected Pool**: Temporary 48-hour storage, viewable in Saved tab, can move to Saved
- **Clean Cards**: No overlay labels/badges, card fills 76% of screen height
- **Action Bar**: Single row of 4 icons below card (Skip ✕, Like ◇, Save ♡, Reveal 👁)
- **Image Progress Bars**: Multi-image products show gold progress indicators at top of card
- **Logout Flow**: Confirmation dialog followed by goodbye message before returning to splash

### Cart System & Detail Page Redesign (December 2025)
- **New Action Bar** on DetailScreen with 4 icons:
  - 🎧 Chat - Customer care for questions about the abaya
  - 💬 Ask Friend - Send to friend for opinion (SMS via Twilio)
  - Add to Cart - Buy items with size selection
  - 🎁 Gift - Gift to someone
- **Cart System**:
  - Add multiple abayas to cart with size selection
  - Choose standard sizes (XS, S, M, L, XL) or custom measurements
  - View cart from header (🛒 icon with count badge)
  - Edit sizes, remove items, checkout together
  - CartScreen with order summary and total
- **Customer Care Chat Modal**: Send questions to support team
- **Cart Badge**: Shows item count in SwipeScreen header

### Checkout Flow with Address & Order Confirmation (December 2025)
- **Checkout Flow**:
  - CartScreen checkout button navigates to CheckoutScreen
  - CheckoutScreen collects shipping and billing addresses
  - Address form includes: Name, Email, Phone, Address, City, Emirate (dropdown), Postal Code
  - "Same as billing" checkbox to copy shipping address
  - Pay button creates order with addresses and redirects to Ziina payment
  - After payment, order confirmation email is sent via SendGrid
- **Order Confirmation Email**:
  - Beautiful HTML email with THE LAMORAH branding (black/gold)
  - Includes: Order number, date, items with images, totals, addresses
  - Sent via SendGrid after successful payment verification
- **Backend Endpoints**:
  - `POST /api/checkout/create-payment` - Creates order with addresses and Ziina payment intent
  - `GET /api/checkout/verify-payment/:orderId` - Verifies payment and sends confirmation email
  - `GET /api/checkout/order/:orderId` - Gets order details
- **Key Files**:
  - `abaya-swipe/src/screens/CheckoutScreen.tsx` - Address form screen
  - `server/src/services/emailService.ts` - SendGrid email service
  - `server/src/routes/checkout.ts` - Checkout API endpoints
- **Environment**: SENDGRID_API_KEY and ZIINA_API_KEY secrets required
  - `server/src/services/ziinaService.ts` - Ziina API integration
  - `abaya-swipe/src/screens/PaymentSuccessScreen.tsx` - Success page
  - `abaya-swipe/src/screens/PaymentCancelScreen.tsx` - Cancel page

### New Features
- 4 abaya categories: Everyday, Occasion, Travel, Couture
- Category-based browsing via ExploreCollectionsScreen
- First-time tutorial overlay for swipe gestures
- UAE emirate-to-city weather mapping

## System Architecture

### Navigation Structure (AppNavigator.tsx)

```
Stack Navigator:
├── Splash (initial if not onboarded)
├── Login
├── OtpScreen (email OTP verification)
├── EmirateSelection
├── Terms
├── Privacy
├── Main (Tab Navigator - initial if onboarded)
│   ├── SwipeTab
│   ├── SavedTab
│   └── ProfileTab
├── Detail (modal)
├── ExploreCollections (modal)
├── CategorySwipe
├── Cart (modal)
├── PaymentSuccess
└── PaymentCancel
```

### Frontend Architecture

**Framework**: React Native with Expo SDK 54
- Cross-platform: iOS, Android, and Web
- Uses Expo's new architecture

**Navigation**: React Navigation v7
- Bottom tabs for main sections (Swipe, Saved, Profile)
- Stack navigator for auth flow and modals

**UI Components**:
- `react-native-deck-swiper` for card-based swiping
- `react-native-reanimated` for animations (useNativeDriver: false for web)
- `react-native-gesture-handler` for gestures

### Design System

**Colors**:
- Primary: Gold (#FFD700)
- Background: Black (#000)
- Text: White (#FFF)
- Secondary text: Grey (#999, #666)
- Borders: Dark (#1a1a1a, #222, #333)

**Typography**:
- Font weights: 300 (light) for luxury feel
- Letter spacing: 1-8 for headings
- Clean sans-serif throughout

### File Structure

```
abaya-swipe/
├── App.tsx
├── src/
│   ├── components/
│   │   ├── SwipeCard.tsx
│   │   └── TutorialOverlay.tsx
│   ├── data/
│   │   └── abayaData.ts (12 abayas, 4 categories)
│   ├── navigation/
│   │   └── AppNavigator.tsx
│   ├── screens/
│   │   ├── SplashScreen.tsx
│   │   ├── LoginScreen.tsx
│   │   ├── EmirateSelectionScreen.tsx
│   │   ├── TermsScreen.tsx
│   │   ├── PrivacyScreen.tsx
│   │   ├── SwipeScreen.tsx
│   │   ├── LikedScreen.tsx (Saved)
│   │   ├── ProfileScreen.tsx
│   │   ├── DetailScreen.tsx
│   │   ├── ExploreCollectionsScreen.tsx
│   │   └── CategorySwipeScreen.tsx
│   ├── services/
│   │   ├── storageService.ts
│   │   ├── weatherService.ts
│   │   ├── notificationService.ts
│   │   ├── aiRecommendationService.ts
│   │   └── trendAnalysisService.ts
│   └── types/
│       └── index.ts
```

### Data Layer

**Storage Service** (storageService.ts):
- Liked abayas, user preferences, swipe history
- User settings (emirate, tutorial flag, onboarding status)
- Complete logout/clear functionality

**Weather Service** (weatherService.ts):
- UAE emirate-to-city coordinate mapping
- OpenWeatherMap API integration
- Fallback to mock data

### Types (types/index.ts)

```typescript
type AbayaCategory = 'Everyday' | 'Occasion' | 'Travel' | 'Couture';

interface Abaya {
  id: string;
  name: string;
  brand: string;
  price: number;
  colors: string[];
  style: string;
  fabric: string;
  description: string;
  imageUrls: string[];
  category: AbayaCategory;
}

interface UserSettings {
  selectedEmirate: string | null;
  hasSeenTutorial: boolean;
  hasCompletedOnboarding: boolean;
  notificationsEnabled: boolean;
}
```

## External Dependencies

### NPM Packages

**Core**:
- `expo` (~54.0.27)
- `react-native` (0.81.5)
- `react` (19.1.0)
- `typescript` (~5.9.2)

**Navigation**:
- `@react-navigation/native` (^7.1.24)
- `@react-navigation/native-stack` (^7.8.5)
- `@react-navigation/bottom-tabs` (^7.8.11)

**UI**:
- `react-native-deck-swiper` (^2.0.19)
- `react-native-gesture-handler` (^2.29.1)
- `react-native-reanimated` (^4.2.0)

**Storage & Network**:
- `@react-native-async-storage/async-storage` (^2.2.0)
- `axios` (^1.13.2)

### Platform Requirements

- **iOS**: iOS 13.4+
- **Android**: API level 21+ (Android 5.0+)
- **Web**: Modern browsers

### Environment Variables

- `EXPO_PUBLIC_WEATHER_API_KEY`: OpenWeatherMap API key (optional, has fallback)

## Running the App

```bash
cd abaya-swipe
npx expo start --web --port 5000
```

The app runs on port 5000 for web preview.

## SMS Notifications (Twilio Integration)

The app uses Twilio SMS for notifications:

### Gift Flow SMS
1. **Recipient Notification**: When a gift order is created, the recipient receives an SMS with a link to submit their measurements
2. **Sender Notification**: When the recipient submits measurements, the sender (buyer) receives an SMS with a link to complete payment

### Opinion Request SMS
Friends receive an SMS with a link to view the abaya and provide their opinion.

## Future Integration Notes

### Stripe Payment Integration (TODO)
The gift flow currently creates orders with `pending` payment status and sends the sender a payment link. To complete the payment flow:
1. Set up Stripe integration via Replit's connector or add STRIPE_SECRET_KEY as a secret
2. Create `/gifts/pay/:orderId` endpoint that:
   - Validates the order exists and belongs to user
   - Creates Stripe checkout session
   - Returns checkout URL or embeds Stripe Elements
3. Add webhook handler for `checkout.session.completed` to update:
   - `order.paymentStatus` to 'paid'
   - `order.stripeSessionId` and `order.stripePaymentId`
   - `order.orderStatus` to 'processing'
4. Backend already supports `stripeSessionId` and `stripePaymentId` fields in gift route
