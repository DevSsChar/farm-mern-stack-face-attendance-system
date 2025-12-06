# 🎓 SmartAttend - AI-Powered Biometric Attendance System

A comprehensive, cutting-edge attendance management system featuring **3D iris tracking**, **AI-powered face verification**, and **role-based access control**. Built with Next.js, Python FastAPI, and MongoDB.

![Next.js](https://img.shields.io/badge/Next.js-16.0.7-black?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-19.2.0-blue?style=flat-square&logo=react)
![Python](https://img.shields.io/badge/Python-3.9+-green?style=flat-square&logo=python)
![FastAPI](https://img.shields.io/badge/FastAPI-0.104.1-teal?style=flat-square&logo=fastapi)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-green?style=flat-square&logo=mongodb)

---

## 🌟 Key Features

### 🔐 **Advanced Biometric Authentication**
- **3D Iris Tracking** using WebGazer.js for real-time eye movement detection
- **AI Face Verification** powered by DeepFace and Facenet512 model
- **Liveness Detection** with MediaPipe face mesh (3D depth analysis)
- **Multi-layered Security** with fallback detection mechanisms

### 👥 **Role-Based Access Control**
- **Three User Roles**: Admin, Faculty, and Student
- **Protected Routes** with middleware authentication
- **Dynamic Dashboards** tailored to each role
- **Granular Permissions** for sensitive operations

### 📊 **Attendance Management**
- **Real-time Face Verification** for attendance logging
- **Duplicate Prevention** (one attendance per day per user)
- **Confidence Scoring** from DeepFace verification
- **Automatic Status Detection** (Present/Late based on time)

### 🎨 **Modern UI/UX**
- **3D Landing Page** with Three.js particle effects
- **Animated Components** using Framer Motion
- **Responsive Design** for desktop and mobile
- **Real-time Toast Notifications** for user feedback

---

## 📁 Project Structure

```
attd-sys/
├── app/                          # Next.js App Router
│   ├── api/                      # API Routes
│   │   ├── auth/                 # NextAuth endpoints
│   │   │   └── [...nextauth]/route.js
│   │   ├── admin/                # Admin-only endpoints
│   │   │   └── create-user/route.js
│   │   ├── user/                 # User management
│   │   │   └── photo/route.js    # Save/retrieve biometric photos
│   │   └── attendance/           # Attendance endpoints
│   │       ├── log/route.js      # Log attendance
│   │       └── check-today/route.js
│   ├── dashboard/                # Admin dashboard
│   │   └── page.js
│   ├── log-atd/                  # Student attendance logging
│   │   └── page.js
│   ├── get-started/              # Biometric registration
│   │   └── page.js
│   ├── login/                    # Login page
│   │   └── page.js
│   ├── layout.js                 # Root layout
│   ├── page.js                   # Landing page
│   └── globals.css               # Global styles
├── components/                   # React Components
│   ├── AdminDashboard.js         # User management dashboard
│   ├── GetStarted.js             # Iris tracking & calibration
│   ├── LandingPage.js            # 3D animated landing
│   ├── Login.js                  # Authentication form
│   ├── LogAttendance.js          # Face verification attendance
│   └── Navbar.js                 # Role-based navigation
├── python/                       # Python FastAPI Backend
│   ├── face_server.py            # Face verification API
│   └── requirements.txt          # Python dependencies
├── models/                       # MongoDB Schemas
│   ├── user.js                   # User schema with biometrics
│   └── attendance.js             # Attendance log schema
├── db/                           # Database Configuration
│   └── connectDB.mjs             # MongoDB connection
├── middleware.js                 # Route protection
└── package.json                  # Node.js dependencies
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ and npm
- **Python** 3.9+
- **MongoDB** (local or Atlas)
- **Webcam** for biometric registration

### 1. Clone the Repository

```bash
git clone <repository-url>
cd attd-sys
```

### 2. Install Node.js Dependencies

```bash
npm install
```

### 3. Set Up Python Environment

```bash
cd python
python -m venv venv

# Windows
venv\Scripts\activate

# Linux/Mac
source venv/bin/activate

pip install -r requirements.txt
```

### 4. Configure Environment Variables

Create a `.env.local` file in the root directory:

```env
# MongoDB Connection
MONGODB_URI=mongodb://localhost:27017/attendance-system
# or use MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/attendance

# NextAuth Configuration
NEXTAUTH_SECRET=your-secret-key-here-generate-with-openssl
NEXTAUTH_URL=http://localhost:3000

# Python API
PYTHON_API_URL=http://localhost:8000
```

Generate `NEXTAUTH_SECRET`:
```bash
openssl rand -base64 32
```

### 5. Start the Development Servers

**Terminal 1 - Next.js Frontend:**
```bash
npm run dev
```

**Terminal 2 - Python FastAPI Backend:**
```bash
cd python
python face_server.py
```

### 6. Access the Application

- **Frontend**: http://localhost:3000
- **Python API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

---

## 🎯 User Roles & Access

### 👑 Admin
**Access**: Full system control

**Routes**:
- `/dashboard` - User management dashboard
- `/get-started` - Biometric registration
- All student and faculty features

**Capabilities**:
- Create new users (Admin/Faculty/Student)
- Assign roles and credentials
- View all system data
- Manage user accounts

### 👨‍🏫 Faculty
**Routes**:
- `/get-started` - Biometric registration
- Future: View student attendance reports

**Capabilities**:
- Register biometric data
- Access profile settings
- Future: Generate attendance reports

### 🎓 Student
**Routes**:
- `/log-atd` - Log attendance with face verification
- `/get-started` - Biometric registration

**Capabilities**:
- Register biometric data (iris + face)
- Log daily attendance via face verification
- View attendance history
- Update profile

---

## 🛣️ API Routes

### Authentication Routes

#### `POST /api/auth/[...nextauth]`
NextAuth.js authentication endpoints for login/logout.

**Features**:
- Credentials provider with email/password
- JWT session management
- Role propagation to session

---

### Admin Routes (Protected)

#### `POST /api/admin/create-user`
Create new users with specified roles.

**Request Body**:
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securePassword123",
  "role": "student"
}
```

**Response**:
```json
{
  "success": true,
  "user": {
    "_id": "...",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "student"
  }
}
```

**Access**: Admin only

---

### User Routes

#### `POST /api/user/photo`
Save biometric photo after registration.

**Request Body**:
```json
{
  "photoData": "data:image/png;base64,...",
  "irisImages": [{
    "imageData": "data:image/png;base64,...",
    "calibrationPoint": "completion",
    "timestamp": "2025-12-06T10:30:00Z"
  }]
}
```

**Response**:
```json
{
  "success": true,
  "message": "Photo saved successfully"
}
```

#### `GET /api/user/photo`
Retrieve registered biometric photo.

**Response**:
```json
{
  "photo": "data:image/png;base64,...",
  "biometricRegistered": true
}
```

---

### Attendance Routes

#### `POST /api/attendance/log`
Log attendance with face verification.

**Request Body**:
```json
{
  "verificationImage": "data:image/png;base64,...",
  "confidence": {
    "distance": 0.25,
    "threshold": 0.6,
    "similarity_percentage": 75
  }
}
```

**Response**:
```json
{
  "success": true,
  "message": "Attendance logged successfully",
  "attendance": {
    "userId": "...",
    "date": "2025-12-06T10:30:00Z",
    "status": "present"
  }
}
```

**Status Logic**:
- Before 9:00 AM → `present`
- After 9:00 AM → `late`

**Protection**: Student role required, prevents duplicate logs

#### `GET /api/attendance/log`
Retrieve attendance history.

**Query Parameters**:
- `startDate` (optional): Filter from date
- `endDate` (optional): Filter to date

**Response**:
```json
{
  "success": true,
  "attendance": [
    {
      "_id": "...",
      "userId": { "name": "John Doe", "email": "john@example.com" },
      "date": "2025-12-06T10:30:00Z",
      "status": "present",
      "confidence": { "similarity_percentage": 75 }
    }
  ]
}
```

#### `GET /api/attendance/check-today`
Check if attendance already logged today.

**Response**:
```json
{
  "logged": true,
  "time": "10:30 AM",
  "data": { /* attendance record */ }
}
```

---

## 🐍 Python API Endpoints

### Face Verification Server (`face_server.py`)

Running on **http://localhost:8000**

#### `POST /api/verify-liveness`
Check for live face presence.

**Request**:
```json
{
  "image": "data:image/png;base64,..."
}
```

**Response**:
```json
{
  "is_live": true,
  "message": "Live face detected with 3D depth variation"
}
```

**Technology**: MediaPipe face mesh with z-coordinate variance analysis

#### `POST /api/verify-face`
Verify face against registered photo.

**Request**:
```json
{
  "current_image": "data:image/png;base64,...",
  "registered_image": "data:image/png;base64,..."
}
```

**Response**:
```json
{
  "success": true,
  "verified": true,
  "confidence": {
    "distance": 0.25,
    "threshold": 0.6,
    "similarity_percentage": 75.5
  },
  "message": "Face verified successfully"
}
```

**Technology**: DeepFace with Facenet512 model, cosine distance metric

#### `POST /api/check-face`
Simple face detection check.

**Request**:
```json
{
  "image": "data:image/png;base64,..."
}
```

**Response**:
```json
{
  "face_detected": true,
  "face_count": 1
}
```

---

## 🔧 Core Technologies

### Frontend Stack
- **Next.js 16.0.7** - React framework with App Router
- **React 19.2.0** - UI library
- **NextAuth.js** - Authentication
- **Framer Motion** - Animations
- **Three.js** - 3D graphics
- **WebGazer.js** - Eye tracking
- **Lucide React** - Icons
- **React Toastify** - Notifications
- **Tailwind CSS** - Styling

### Backend Stack
- **FastAPI 0.104.1** - Python web framework
- **DeepFace 0.0.79** - Face recognition
- **MediaPipe 0.10.8** - Face detection & mesh
- **OpenCV 4.8.1.78** - Image processing
- **TensorFlow 2.15.0** - ML backend
- **Uvicorn 0.24.0** - ASGI server

### Database
- **MongoDB** - NoSQL database
- **Mongoose** - ODM for Node.js

---

## 📊 Database Schemas

### User Model (`models/user.js`)

```javascript
{
  name: String (required),
  email: String (required, unique),
  password: String (required, hashed with bcrypt),
  role: String (enum: ['admin', 'faculty', 'student']),
  registeredPhoto: String (base64 image),
  irisImages: [{
    imageData: String,
    calibrationPoint: String,
    timestamp: Date
  }],
  biometricRegistered: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### Attendance Model (`models/attendance.js`)

```javascript
{
  userId: ObjectId (ref: 'User'),
  date: Date (default: Date.now),
  verificationImage: String (base64),
  confidence: {
    distance: Number,
    threshold: Number,
    similarity_percentage: Number
  },
  status: String (enum: ['present', 'late', 'absent']),
  createdAt: Date
}

// Unique index: userId + date (prevents duplicates)
```

---

## 🔒 Security Features

### Route Protection (middleware.js)

```javascript
Protected Routes:
- /dashboard → Admin only
- /api/admin/* → Admin only
- /log-atd → Student only
- All routes → Authenticated users only
```

### Authentication Flow
1. User enters credentials on `/login`
2. NextAuth validates against MongoDB
3. JWT token generated with role
4. Session stored with user data + role
5. Middleware checks role on protected routes
6. Unauthorized → Redirect to appropriate page

### Biometric Security
- **Clean Face Storage**: Only raw face images stored (no overlays)
- **Liveness Detection**: Prevents photo/video spoofing
- **Confidence Thresholds**: Minimum 60% similarity required
- **Fallback Detection**: OpenCV Haar Cascade if MediaPipe fails
- **Session Validation**: All API calls require valid session

---

## 🎨 Key Components

### `LandingPage.js`
- 3D particle system with Three.js
- Animated hero section
- Feature showcase with icons
- Call-to-action buttons

### `GetStarted.js`
- WebGazer.js integration for iris tracking
- 5-point calibration system
- Real-time gaze visualization
- Dual canvas system (display + clean save)
- Automatic photo capture post-calibration

### `LogAttendance.js`
- Camera activation with getUserMedia
- Liveness verification check
- Face verification against registered photo
- Attendance logging with status
- Toast notifications for feedback
- Duplicate prevention check

### `AdminDashboard.js`
- User creation form with role selection
- Real-time user list display
- Role-based filtering
- Success/error notifications

### `Navbar.js`
- Role-based menu items
- Admin: Dashboard link
- Student: Log Attendance link
- Profile dropdown with logout
- Mobile-responsive design

---

## 🚦 User Workflows

### 1️⃣ Admin Creates Student Account
1. Admin logs in → `/dashboard`
2. Fills create user form (name, email, password, role: student)
3. Submits form → `POST /api/admin/create-user`
4. Student account created in MongoDB
5. Admin shares credentials with student

### 2️⃣ Student Biometric Registration
1. Student logs in with credentials
2. Navigates to `/get-started`
3. Clicks "Start Camera" → WebGazer initializes
4. Positions face in camera frame
5. Clicks "Start Calibration"
6. Looks at and clicks 5 calibration points
7. System captures **clean face photo** (no overlays)
8. Photo saved to MongoDB → `POST /api/user/photo`
9. `biometricRegistered` flag set to `true`

### 3️⃣ Student Logs Attendance
1. Student navigates to `/log-atd`
2. Clicks "Start Camera"
3. Positions face in frame
4. Clicks "Verify & Log Attendance"
5. System captures current frame
6. **Liveness Check** → `POST http://localhost:8000/api/verify-liveness`
   - MediaPipe checks 3D face depth
   - Prevents photo/video spoofing
7. Fetches registered photo → `GET /api/user/photo`
8. **Face Verification** → `POST http://localhost:8000/api/verify-face`
   - DeepFace compares faces
   - Returns confidence score
9. If verified (>60% similarity):
   - Logs attendance → `POST /api/attendance/log`
   - Status: "present" if before 9 AM, else "late"
   - Prevents duplicate logs for same day
10. Success toast notification displayed

---

## 🛠️ Configuration

### MongoDB Connection (`db/connectDB.mjs`)
```javascript
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
});
```

### NextAuth Config (`app/api/auth/[...nextauth]/route.js`)
```javascript
providers: [
  CredentialsProvider({
    async authorize(credentials) {
      // Verify against MongoDB
      // Return user with role
    }
  })
],
callbacks: {
  async jwt({ token, user }) {
    // Add role to token
  },
  async session({ session, token }) {
    // Add role to session
  }
}
```

### FastAPI Server (`python/face_server.py`)
```python
app = FastAPI()

# CORS configuration for Next.js
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Run with: python face_server.py
# Server: http://localhost:8000
```

---

## 📈 Future Enhancements

### Planned Features
- [ ] Faculty attendance reports dashboard
- [ ] Bulk user import via CSV
- [ ] Email notifications for absences
- [ ] Attendance analytics and charts
- [ ] Mobile app (React Native)
- [ ] Geolocation verification
- [ ] Multi-camera support
- [ ] Attendance export (PDF/Excel)
- [ ] Real-time attendance monitoring
- [ ] Parent portal for student attendance

### Potential Improvements
- [ ] Redis caching for sessions
- [ ] Docker containerization
- [ ] CI/CD pipeline
- [ ] Automated testing (Jest, Pytest)
- [ ] Performance monitoring (Sentry)
- [ ] CDN for static assets
- [ ] Progressive Web App (PWA)

---

## 🐛 Troubleshooting

### Python Server Issues

**Protobuf Error**: `ImportError: cannot import name 'runtime_version'`
```bash
pip install protobuf==3.20.3
```

**TensorFlow Warning**: `Could not load dynamic library`
- This is normal if you don't have GPU
- CPU mode works fine for face verification

**MediaPipe Error**: `'SymbolDatabase' object has no attribute 'GetPrototype'`
- System automatically falls back to OpenCV Haar Cascade
- Face detection continues normally

### Frontend Issues

**Camera Not Working**:
- Check browser permissions (allow camera access)
- Use HTTPS or localhost only (getUserMedia requirement)
- Restart browser if camera is stuck

**Face Not Detected**:
- Ensure good lighting conditions
- Position face centered in frame
- Remove glasses/hats if possible
- Try different angles

**Attendance Already Logged**:
- System prevents duplicate logs per day
- Check `/api/attendance/check-today` response
- Wait until next day for new log

### Database Issues

**Connection Failed**:
```bash
# Check MongoDB is running
# Windows:
net start MongoDB

# Linux/Mac:
sudo systemctl start mongod
```

**Authentication Error**:
- Verify `.env.local` has correct `MONGODB_URI`
- Check username/password if using Atlas
- Ensure IP whitelist includes your address (Atlas)

---

## 📝 Development Scripts

```bash
# Start Next.js development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run Python face server
cd python && python face_server.py

# Install Python dependencies
cd python && pip install -r requirements.txt

# Update user role (admin script)
node scripts/updateUserRole.mjs
```

---

## 📄 License

This project is part of an educational attendance management system. All rights reserved.

---

## 👥 Contributors

Built with ❤️ using cutting-edge AI and biometric technologies.

---

## 📞 Support

For issues or questions:
1. Check troubleshooting section above
2. Review API documentation at http://localhost:8000/docs
3. Check browser console for frontend errors
4. Review Python terminal for backend errors

---

## 🎓 Technical Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Browser                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Landing     │  │  Login       │  │  Get Started │      │
│  │  Page        │  │  Component   │  │  (Iris)      │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│         │                   │                   │            │
│         └───────────────────┴───────────────────┘            │
│                             │                                │
│                             ▼                                │
│                  ┌──────────────────────┐                   │
│                  │   Next.js Frontend   │                   │
│                  │   (localhost:3000)   │                   │
│                  └──────────────────────┘                   │
└─────────────────────────────────────────────────────────────┘
                             │
                             │ HTTP/REST
                             │
            ┌────────────────┴────────────────┐
            │                                  │
            ▼                                  ▼
┌──────────────────────┐          ┌──────────────────────┐
│   Next.js API        │          │   Python FastAPI     │
│   (NextAuth + CRUD)  │          │   (Face Verification)│
│   localhost:3000/api │          │   localhost:8000     │
└──────────────────────┘          └──────────────────────┘
            │                                  │
            │                                  │
            ▼                                  ▼
┌──────────────────────┐          ┌──────────────────────┐
│   MongoDB Database   │          │   DeepFace + ML      │
│   - Users            │          │   - Facenet512       │
│   - Attendance       │          │   - MediaPipe        │
│   - Biometrics       │          │   - OpenCV           │
└──────────────────────┘          └──────────────────────┘
```

---

**SmartAttend** - Making attendance tracking intelligent, secure, and seamless. 🚀
