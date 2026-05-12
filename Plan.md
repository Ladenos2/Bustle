# Flint Transit – Implementation Plan

### 1. Vision & Platform Strategy
*   **Platform**: Mobile-first Responsive Web Application (PWA). While the user requested Android/Kotlin, this web-based approach allows for instant deployment and testing within the AI Studio environment while maintaining a native-like high-tech UI.
*   **Aesthetic**: "Technical Dashboard / Data Grid" mixed with "Atmospheric / Immersive Media". Clean lines, precision data, and glowing 3D elements.

### 2. 3D Asset Pipeline & Rendering
*   **Engine**: Three.js integrated with React-Three-Fiber (R3F).
*   **3D Map Markers**: Flint buses will be rendered as low-poly 3D models using Three.js overlays on Google Maps.
*   **Immersive Booking**: A specialized R3F component for the "Interior View". Users can orbit the 3D cabin and click on seats (Three.js `mesh` elements with interaction handlers).
*   **Gravity Zones**: Shader-based pulse animations on the map using Three.js `CircleGeometry` with additive blending.

### 3. Backend Architecture (Firebase)
*   **Database**: Firestore (replacing Supabase per environment preference).
*   **Schema**:
    *   `users`: KYC, wallet balance, Eco-Points, student ID.
    *   `vehicles`: Type (Free/Premium), model URL, capacity, status.
    *   `locations`: Real-time GPS streams (High-frequency updates).
    *   `bookings`: Linked to `userId`, `vehicleId`, and specific `seatId`.
    *   `academic_schedules`: User timetables for proactive alerts.
*   **Auth**: Firebase Auth (Google Login).

### 4. Advanced Functionality
*   **Ghost Bus Predictor**: Real-time aggregation of user-reported 'Full'/'Arrived' flags, processed server-side to adjust ETA predictions.
*   **Eco-Gamification**: A point system stored in the user profile, earned through "Truth Reporting" and redeemed for ride vouchers.
*   **Academic Sync**: A feature to parse student schedules and calculate "Walk + Wait + Ride" times to ensure students reach class perfectly.

### 5. Implementation Phases
1.  **UI/UX Foundation**: Mobile shell, Map integration, and 3D Model loading.
2.  **Real-time Logic**: Firestore listeners for live vehicle movement.
3.  **Booking Engine**: 3D seat selector logic and transactional wallet flow.
4.  **Special Features**: Ghost bus predictor and gamification UI.

---
*Note: I will be using Three.js and Google Maps React components to deliver the 3D experience in the browser.*
