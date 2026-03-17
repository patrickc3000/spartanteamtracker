# Spartan Team Tracker - Web Application

A web-based application for tracking Spartan race teams in real-time.

## 🚀 What's Included

This web application was migrated from the React Native version and includes:

### ✅ Completed Features
- **Authentication System**: Email/password signup and login
- **Firebase Integration**: Complete Firebase Web SDK setup
- **User Profiles**: Firestore-backed user management
- **Responsive Design**: Works on desktop, tablet, and mobile browsers
- **Type Safety**: Full TypeScript implementation
- **State Management**: Zustand for global state
- **Routing**: React Router for navigation

### 📦 Migrated Code (100% Reusable)
- **Types** (`src/types/`): User, Team, Race, Location, Metrics
- **Utilities** (`src/utils/`): formatters, geo calculations, race calculations
- **State** (`src/stores/`): Authentication store
- **Services** (`src/services/`): Authentication service adapted for web

### 🔜 Coming Soon
- Team management with invite codes
- Race tracking with GPS
- Live maps with participant locations
- Real-time race metrics
- Checkpoint tracking

## 🛠️ Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Firebase
Edit `src/config/firebase.config.ts` and replace with your Firebase project credentials:
```typescript
export const firebaseConfig = {
  apiKey: 'your-api-key',
  authDomain: 'your-project.firebaseapp.com',
  projectId: 'your-project-id',
  storageBucket: 'your-project.firebasestorage.app',
  messagingSenderId: 'your-sender-id',
  appId: 'your-app-id',
};
```

To get these values:
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project (or create a new one)
3. Go to Project Settings > General
4. Scroll to "Your apps" section
5. Click "Add app" → Web (</>) icon
6. Copy the config values

### 3. Enable Firebase Authentication
1. In Firebase Console, go to Authentication
2. Click "Get Started"
3. Enable "Email/Password" provider
4. Save

### 4. Set up Firestore Database
1. In Firebase Console, go to Firestore Database
2. Click "Create database"
3. Choose "Start in test mode" (for development)
4. Select a location
5. Click "Enable"

## 🚀 Running the Application

### Development Mode
```bash
npm run dev
```

This will start the development server at http://localhost:3000

### Build for Production
```bash
npm run build
```

### Preview Production Build
```bash
npm run preview
```

## 📁 Project Structure

```
spartan-team-tracker-web/
├── src/
│   ├── config/          # Firebase configuration
│   ├── services/        # Authentication service
│   ├── stores/          # Zustand state management
│   ├── types/           # TypeScript type definitions
│   ├── utils/           # Utility functions
│   ├── pages/           # Page components (Login, Signup, Home)
│   ├── components/      # Reusable components (future)
│   ├── styles/          # CSS stylesheets
│   ├── App.tsx          # Main app component with routing
│   └── main.tsx         # Application entry point
├── index.html           # HTML template
├── vite.config.ts       # Vite configuration
├── tsconfig.json        # TypeScript configuration
└── package.json         # Dependencies and scripts
```

## 🔧 Technology Stack

- **Frontend Framework**: React 19
- **Build Tool**: Vite 8
- **Language**: TypeScript 5
- **Routing**: React Router 7
- **State Management**: Zustand 5
- **Backend**: Firebase 12
  - Authentication
  - Firestore
  - Storage
- **Styling**: CSS

## 📝 Next Development Steps

1. **Configure Firebase** (see Setup Instructions above)
2. **Test Authentication**: Sign up and login
3. **Add Team Management**:
   - Create/join teams
   - Invite code system
   - Team member list
4. **Implement Race Tracking**:
   - Create race events
   - GPS location tracking (Web Geolocation API)
   - Real-time updates
5. **Add Maps**:
   - Integrate Leaflet or Mapbox
   - Show participant locations
   - Display race course
6. **Build Dashboard**:
   - Race metrics
   - Team statistics
   - Progress tracking

## 🌐 Deployment Options

### Option 1: Firebase Hosting (Recommended)
```bash
npm install -g firebase-tools
firebase login
firebase init hosting
npm run build
firebase deploy
```

### Option 2: Vercel
1. Push to GitHub
2. Import project in Vercel
3. Deploy automatically on push

### Option 3: Netlify
1. Drag and drop `dist` folder to Netlify
2. Or connect GitHub repo for auto-deploy

## 🐛 Troubleshooting

### Issue: "node is not recognized" error during npm install
**Solution**: This is a Windows PATH issue with npm scripts. Use `npm install --ignore-scripts` instead.

### Issue: Firebase errors in console
**Solution**: Make sure you've configured `firebase.config.ts` with your actual Firebase credentials.

### Issue: Page refreshes redirect to login
**Solution**: This is expected - authentication state is maintained by Firebase.

## 📚 Resources

- [React Documentation](https://react.dev/)
- [Vite Documentation](https://vitejs.dev/)
- [Firebase Web SDK](https://firebase.google.com/docs/web/setup)
- [React Router](https://reactrouter.com/)
- [Zustand](https://github.com/pmndrs/zustand)

## 🤝 Contributing

This project was migrated from React Native. When adding features:
1. Reuse existing types and utilities when possible
2. Follow the established project structure
3. Use TypeScript for type safety
4. Test on multiple browsers and screen sizes

## 📄 License

ISC
