# FixNear — Premium Local Services Marketplace

**Tagline:** *Find Help. Fix Problems.*

FixNear is a full-stack mobile and web marketplace application connecting customers with verified local service professionals for repairs, maintenance, installations, and technical support.

Built with **React Native**, **Expo SDK 58**, **Expo Router**, **TypeScript**, and **Supabase**.

---

## 📱 Core Features

### 1. Customer Marketplace Experience
- **Interactive Location Header:** Real-time service location selection with customizable neighborhood presets.
- **Modern Search & Filter System:** Search by category, trade specialty, provider name, or common household problems.
- **Promotional Banners Carousel:** Swipeable cards highlighting seasonal offers (AC repair, motorcycle tune-ups, home fixes, PC diagnostics).
- **Popular Services Carousel:** Rapid-access cards for top weekly services with transparent starting prices.
- **6 Image-Based Service Categories:**
  1. Cars & Automotive
  2. Appliances
  3. Home & House
  4. Motorcycles
  5. Electronics
  6. PC & Computers
- **Recommended For You:** High-rating service packages with duration, verified badges, and 1-tap booking.
- **Nearby Professionals:** Vetted local specialists with ratings, reviews, verified badges, and real-time availability.
- **Recent Work Feed:** Photo-based portfolio posts from professionals with high-resolution image inspection modals.
- **Why Choose FixNear?:** Customer trust pillars (Verified Pros, Transparent Pricing, Real Reviews, Easy Booking).

### 2. Comprehensive Professional Profile & Portfolio
- Detailed profiles with ratings, review count, completed job stats, hourly rates, and bio.
- **Portfolio Gallery:** Project photo logs, before-and-after work, service category tags, and full-screen image inspection.
- **Interactive Service Request:** 3-step booking wizard (Select package -> Describe problem & upload photos -> Set schedule & location -> Review & submit).
- **Direct Messaging:** Instant chat with providers from their profile.
- **Favorites:** 1-tap save/unsave professionals with instant feedback.

### 3. Service Provider Interface & Dashboard
- **Role-Based Bottom Navigation:** Dedicated provider navigation.
- **Provider Dashboard:**
  - Key business metrics: Total Requests, Pending, Completed Jobs, Earnings ($).
  - Availability Toggle: Live switch between *Available Now* (🟢) and *Busy* (🔴).
  - Incoming Requests Manager: Accept or decline service requests with real-time status updates.
  - Published Services Management: Add new service packages and update rates.
  - Project Portfolio Publisher: Upload completed work with images, categories, and descriptions.

### 4. Messaging & Bookings Management
- **Conversations & Chat:** One-to-one real-time customer-provider messaging with timestamps, online indicators, and search.
- **Bookings Lifecycle:** Track Upcoming, Completed, and Cancelled requests with reference IDs, full details modal, and cancellation safeguards.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Framework** | Expo SDK 58 (React Native 0.88) |
| **Routing** | Expo Router (File-based navigation in `src/app`) |
| **Language** | TypeScript (Strict mode, zero compilation errors) |
| **Backend & DB** | Supabase (PostgreSQL, Supabase Auth, Row Level Security) |
| **Storage** | Supabase Storage (`avatars` and `portfolio` buckets) |
| **Icons** | Lucide React Native (`lucide-react-native`) |
| **Platform Storage** | SSR-safe platform-adaptive auth storage (Native + Web) |

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js (v18 or higher recommended)
- npm or yarn

### 2. Installation
```bash
npm install
```

### 3. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Update your credentials in `.env`:
```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-actual-anon-or-publishable-key
```
*Note: If no credentials are provided, FixNear automatically runs in offline/demo mode so all screens and flows remain 100% interactive for testing.*

### 4. Running the Development Server
```bash
# Start standard Expo bundler
npx expo start

# Open on Android Emulator / Device
npx expo start --android

# Open on Web Browser (Zero SSR errors)
npx expo start --web
```

---

## 🗄️ Database Setup & Migrations

FixNear includes a complete PostgreSQL migration file covering all 12 core tables, Row Level Security (RLS) policies, indexes, and storage buckets:

**Migration File:** `supabase/migrations/20261125_fixnear_complete_marketplace.sql`

### How to apply:
1. Log in to your [Supabase Dashboard](https://supabase.com/dashboard).
2. Open your FixNear project -> **SQL Editor**.
3. Create a **New query**.
4. Paste the contents of `supabase/migrations/20261125_fixnear_complete_marketplace.sql` and click **Run**.

---

## 📦 Production Builds

### Android Build (EAS)
```bash
# Install EAS CLI
npm install -g eas-cli

# Configure build
eas build:configure

# Build Android APK / AAB
eas build --platform android --profile production
```

### Web Production Export
```bash
npx expo export --platform web
```
The static web bundle will be generated inside the `dist/` directory, ready to be hosted on Vercel, Netlify, Cloudflare Pages, or AWS S3.

---

## 🧪 Quality Assurance & Type Checking

To verify TypeScript integrity at any time:
```bash
npx tsc --noEmit
```
To run linting:
```bash
npx expo lint
```

---

*FixNear — Built with craftsmanship for local communities.*
