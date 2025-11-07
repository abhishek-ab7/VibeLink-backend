# 🚀 VibeLink Backend - Quick Start Guide

Get the backend API running in 5 minutes!

## ⚡ Prerequisites

- Node.js 18+ installed
- MongoDB running (local or Atlas)
- Git installed

## 📦 Step 1: Install Dependencies

```bash
cd backend
npm install
```

## 🔧 Step 2: Setup Environment

```bash
# Copy example env file
cp .env.example .env
```

Edit `.env` file with your credentials:

```env
# Minimum required for local development
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:3000

# MongoDB (local)
MONGODB_URI=mongodb://localhost:27017/vibelink

# JWT Secrets (change these!)
JWT_SECRET=your_secret_key_here_change_this
JWT_REFRESH_SECRET=your_refresh_secret_here

# Email (optional for testing)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Cloudinary (required for image uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Razorpay (required for payments)
RAZORPAY_KEY_ID=your_key_id
RAZORPAY_KEY_SECRET=your_key_secret
```

## 🏃 Step 3: Run the Server

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

You should see:
```
╔═══════════════════════════════════════╗
║   🚀 VibeLink API Server Started     ║
║                                       ║
║   Environment: development            ║
║   Port: 5000                          ║
║   URL: http://localhost:5000         ║
╚═══════════════════════════════════════╝
```

## ✅ Step 4: Test the API

### Health Check
```bash
curl http://localhost:5000/api/health
```

Expected response:
```json
{
  "success": true,
  "message": "API is running",
  "environment": "development",
  "timestamp": "2025-11-07T..."
}
```

### Register a User
```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "password123",
    "gender": "male",
    "age": 25,
    "city": "Mumbai",
    "interests": ["Travel", "Food"]
  }'
```

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

Save the `token` from response for authenticated requests.

### Get Current User
```bash
curl http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## 🎯 Common Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get current user |
| GET | `/api/users/browse` | Browse profiles |
| POST | `/api/interests/send` | Send interest |
| GET | `/api/interests/received` | Get received interests |
| POST | `/api/wallet/create-order` | Create token purchase order |
| GET | `/api/notifications` | Get notifications |

## 🔑 Getting API Keys

### Cloudinary (Image Storage)
1. Sign up at https://cloudinary.com
2. Go to Dashboard
3. Copy Cloud Name, API Key, API Secret

### Razorpay (Payments)
1. Sign up at https://razorpay.com
2. Go to Settings → API Keys
3. Generate Test Keys (use test mode for development)
4. Copy Key ID and Key Secret

### Gmail (Email)
1. Enable 2-Factor Authentication
2. Go to Security → App Passwords
3. Generate app password
4. Use this in EMAIL_PASS

## 🐛 Troubleshooting

### MongoDB Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Solution:** Make sure MongoDB is running
```bash
# Mac
brew services start mongodb-community

# Linux
sudo systemctl start mongod

# Or use MongoDB Atlas (cloud)
```

### Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::5000
```
**Solution:** Change PORT in .env or kill process on port 5000
```bash
# Find process
lsof -i :5000

# Kill process
kill -9 <PID>
```

### JWT Token Invalid
**Solution:** Make sure JWT_SECRET is set in .env and doesn't contain spaces

### Cloudinary Upload Error
**Solution:** Check credentials in .env and ensure files are < 5MB

## 📱 Connect Frontend

In your frontend `.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

Update Zustand stores to use real API:
```javascript
// Example: authStore.js
const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password })
});
```

## 🚀 Next Steps

1. ✅ API is running
2. ✅ Test basic endpoints
3. ✅ Connect frontend
4. ⏭️  Implement real-time features
5. ⏭️  Add admin panel
6. ⏭️  Deploy to production

## 📚 Full Documentation

See [README.md](./README.md) for complete API documentation.

## 🆘 Need Help?

- Check logs in `logs/` directory
- Enable debug logging: `NODE_ENV=development`
- Create issue on GitHub

---

**Happy Coding! 🎉**
