```markdown
# Vuzly — Student Ecosystem & Housing Platform

A full-stack single-page application (SPA) built for university students to find housing, match with roommates, chat in real time, and receive live notifications and web push updates.

**Live Demo:** [vuzly.netlify.app](https://vuzly.netlify.app)

---

## Key Features

- **Housing & Community Feed:** Browse, create, edit, comment on, and bookmark listings/posts with multi-image uploads, client/server validation, and pagination.
- **Interactive Map & Geocoding:** Explore student housing listings on an interactive map with location geocoding.
- **Roommate Matching:** Swipe and filter roommate profiles with compatibility scoring and mutual likes.
- **Real-Time Chat & Notifications:** Instant messaging and live activity notifications powered by **Socket.IO** and REST endpoints.
- **PWA & Web Push Notifications:** Progressive Web App support with Service Worker (`sw.ts`), browser push subscriptions, and iOS push setup flow.
- **Auth, Verification & Moderation:** Session management via **JWT** and **cookies**, student verification workflow, and admin moderation tools.
- **Media & API Security:** Image optimization and storage via **Cloudinary**, plus request validation, sanitization, caching, and rate limiting.

---

## Tech Stack

### Frontend
- **Language:** TypeScript, JavaScript (ES6+)
- **Framework & Bundler:** React, Vite
- **State & Routing:** Context API (`AuthContext`, `NotificationsContext`, `SocketContext`, `ThemeContext`), React Router
- **Styling:** CSS Modules, CSS3, HTML5
- **Real-Time & PWA:** Socket.IO Client, Service Worker, Web Push API

### Backend & Infrastructure
- **Runtime & Framework:** Node.js, Express
- **Real-Time:** Socket.IO
- **Database & ODM:** MongoDB, Mongoose
- **Media, Mail & Utilities:** Cloudinary, Nodemailer, Geocoding, In-Memory Cache
- **Security & Auth:** JWT, Cookies, Rate Limiting, Input Sanitization & Validation
- **Deployment:** Netlify (Frontend), Render (Backend)

---

## Project Structure

```text
Vuzly/
├── client/
│   └── src/
│       ├── api/            # Axios instance & API modules (auth, posts, chat, roommate, push, etc.)
│       ├── components/     # Reusable UI components & CSS Modules
│       ├── context/        # Auth, Notifications, Socket, and Theme contexts
│       ├── layouts/        # Main application layout
│       ├── pages/          # Route-level pages (Home, PostPage, MapPage, Roommate, Messages, Profile, etc.)
│       ├── types/          # TypeScript interfaces & Workbox declarations
│       ├── utils/          # Compatibility logic, image rotation, time formatting, push helpers
│       ├── App.tsx
│       ├── index.tsx
│       ├── index.css
│       └── sw.ts
├── server/
│   └── src/
│       ├── config/         # MongoDB & Cloudinary configuration
│       ├── middleware/     # Auth, optionalAuth, rateLimit, sanitize, validate
│       ├── models/         # Mongoose schemas (User, Post, Comment, Conversation, Message, etc.)
│       ├── routes/         # REST API endpoints
│       ├── utils/          # Cache, geocode, jwt, logger, mailer, notify, optimizeImage, push, uploadAvatar
│       ├── validation/     # Request validation schemas
│       ├── app.ts
│       ├── server.ts
│       └── socket.ts
└── README.md

```

---

## Getting Started Locally

### Prerequisites

* **Node.js** (v18+)
* **npm**
* **MongoDB** database (e.g., MongoDB Atlas)
* **Cloudinary** account

### 1. Clone the Repository

```bash
git clone [https://github.com/Lertyj/Vuzly.git](https://github.com/Lertyj/Vuzly.git)
cd Vuzly

```

### 2. Backend Setup

```bash
cd server
npm install

```

Create a `.env` file inside `server/` with your environment variables:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

```

Run the backend in development mode:

```bash
npm run dev

```

### 3. Frontend Setup

Open a new terminal window:

```bash
cd client
npm install

```

Create a `.env` file inside `client/`:

```env
VITE_API_URL=http://localhost:5000/api

```

Run the frontend development server:

```bash
npm run dev

```

---

## Deployment

* **Frontend:** Hosted on **Netlify** ([vuzly.netlify.app](https://www.google.com/url?sa=E&source=gmail&q=https://vuzly.netlify.app))
* **Backend & WebSockets:** Hosted on **Render** with production environment variables and CORS/cookie configuration aligned with the client origin.

---

## Author

**Aliaksei Khudzik**

* GitHub: [@Lertyj](https://github.com/Lertyj)
* Telegram: [@lertyjj](https://www.google.com/search?q=https://t.me/lertyjj)
* Email: alexeywebdevelop@gmail.com

```

```
