# 🚀 Backend Deployment Guide for VibeLink

Deploy your backend to Railway, Render, or Heroku and connect to your Vercel frontend.

## Frontend URL
```
https://vibe-link-nine.vercel.app/
```

---

## Option 1: Deploy to Railway (Recommended) ⭐

### Why Railway?
- Free tier with $5 credit/month
- Auto-deploy from GitHub
- Easy MongoDB setup
- Fast deployment

### Steps:

#### 1. Create Railway Account
- Go to https://railway.app
- Sign up with GitHub

#### 2. Create New Project
- Click "New Project"
- Select "Deploy from GitHub repo"
- Choose your `VibeLink` repository
- Select the `backend` folder as root directory

#### 3. Add MongoDB Database
- Click "+ New"
- Select "Database" → "Add MongoDB"
- Railway will automatically provision a MongoDB instance
- Connection string will be auto-added as `MONGO_URL`

#### 4. Set Environment Variables
Go to your backend service → Variables tab:

```env
NODE_ENV=production
PORT=5000
FRONTEND_URL=https://vibe-link-nine.vercel.app

# MongoDB (auto-added by Railway)
MONGODB_URI=${{MONGO_URL}}

# JWT Secrets (generate random strings)
JWT_SECRET=your_production_secret_key_min_32_chars
JWT_REFRESH_SECRET=your_refresh_secret_key_min_32_chars
JWT_EXPIRE=7d
JWT_REFRESH_EXPIRE=30d

# Email (Gmail)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-gmail-app-password
EMAIL_FROM=VibeLink <noreply@vibelink.com>

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Razorpay
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Token Pricing
TOKEN_PRICE_100=99
TOKEN_PRICE_200=189
TOKEN_PRICE_500=449
TOKEN_PRICE_1000=799
COMMISSION_RATE=0.80
```

#### 5. Configure Build Settings
- Build Command: `npm install`
- Start Command: `npm start`
- Root Directory: `/backend`

#### 6. Deploy
- Railway will auto-deploy
- Get your deployment URL (e.g., `https://vibelink-production.up.railway.app`)

#### 7. Update Frontend
Update your Vercel environment variables:
```env
VITE_API_URL=https://vibelink-production.up.railway.app/api
VITE_RAZORPAY_KEY=your_razorpay_key_id
```

Redeploy frontend on Vercel.

---

## Option 2: Deploy to Render

### Steps:

#### 1. Create Render Account
- Go to https://render.com
- Sign up with GitHub

#### 2. Create Web Service
- Click "New +"
- Select "Web Service"
- Connect your GitHub repo
- Select `backend` directory

#### 3. Configure Service
```
Name: vibelink-backend
Region: Choose nearest
Branch: main
Root Directory: backend
Runtime: Node
Build Command: npm install
Start Command: npm start
```

#### 4. Add MongoDB
- Create separate MongoDB service on Render
- Or use MongoDB Atlas (free tier)

#### 5. Set Environment Variables
Same as Railway (see above)

#### 6. Deploy
- Click "Create Web Service"
- Wait for deployment (5-10 min)
- Get your URL: `https://vibelink-backend.onrender.com`

---

## Option 3: Deploy to Heroku

### Steps:

#### 1. Install Heroku CLI
```bash
npm install -g heroku
heroku login
```

#### 2. Create Heroku App
```bash
cd backend
heroku create vibelink-api
```

#### 3. Add MongoDB
```bash
# Using MongoDB Atlas addon
heroku addons:create mongodb-atlas:sandbox

# Or use MongoDB Atlas directly
# Get connection string from https://cloud.mongodb.com
```

#### 4. Set Config Vars
```bash
heroku config:set NODE_ENV=production
heroku config:set FRONTEND_URL=https://vibe-link-nine.vercel.app
heroku config:set JWT_SECRET=your_secret
heroku config:set JWT_REFRESH_SECRET=your_refresh_secret
heroku config:set CLOUDINARY_CLOUD_NAME=your_cloud_name
heroku config:set CLOUDINARY_API_KEY=your_api_key
heroku config:set CLOUDINARY_API_SECRET=your_api_secret
heroku config:set RAZORPAY_KEY_ID=your_key_id
heroku config:set RAZORPAY_KEY_SECRET=your_key_secret
# ... set all environment variables
```

#### 5. Deploy
```bash
git push heroku main
heroku logs --tail
```

---

## 🔑 Getting API Keys

### Cloudinary (Free - Image Storage)
1. Sign up: https://cloudinary.com/users/register/free
2. Dashboard → Cloud Name, API Key, API Secret
3. Free tier: 25GB storage, 25GB bandwidth/month

### Razorpay (Free for Testing)
1. Sign up: https://dashboard.razorpay.com/signup
2. Test Mode → Settings → API Keys → Generate Test Key
3. Copy Key ID and Key Secret
4. **Important:** Use test mode for development

### MongoDB Atlas (Free)
1. Sign up: https://www.mongodb.com/cloud/atlas/register
2. Create free cluster (M0)
3. Database Access → Add User
4. Network Access → Add IP (0.0.0.0/0 for now)
5. Connect → Get connection string

### Gmail App Password
1. Enable 2FA: https://myaccount.google.com/security
2. App Passwords: https://myaccount.google.com/apppasswords
3. Select "Mail" and "Other"
4. Copy the 16-character password

---

## 🔗 Connect Frontend to Backend

### Update Frontend Environment Variables

On Vercel:
1. Go to your project
2. Settings → Environment Variables
3. Add/Update:

```env
VITE_API_URL=https://your-backend-url.railway.app/api
VITE_RAZORPAY_KEY=rzp_test_xxxxx
VITE_APP_URL=https://vibe-link-nine.vercel.app
```

4. Redeploy: Deployments → Redeploy

### Update Zustand Stores

Your stores should already be using:
```javascript
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
```

Make sure all API calls use this variable.

---

## ✅ Test Deployment

### 1. Check Backend Health
```bash
curl https://your-backend-url/api/health
```

Expected response:
```json
{
  "success": true,
  "message": "API is running",
  "environment": "production",
  "timestamp": "2025-11-07T..."
}
```

### 2. Test Signup
```bash
curl -X POST https://your-backend-url/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "password123",
    "gender": "male",
    "age": 25,
    "city": "Mumbai"
  }'
```

### 3. Test from Frontend
- Go to https://vibe-link-nine.vercel.app/
- Click "Sign Up"
- Create account
- Check browser console for API calls
- Check Network tab for responses

---

## 🐛 Troubleshooting

### CORS Error
```
Access to fetch at 'https://backend.com/api/...' from origin 'https://vibe-link-nine.vercel.app' has been blocked by CORS
```

**Solution:** Ensure `FRONTEND_URL` in backend .env is set to:
```
FRONTEND_URL=https://vibe-link-nine.vercel.app
```

### MongoDB Connection Error
```
MongoServerError: bad auth: Authentication failed
```

**Solution:** 
- Check MongoDB username/password
- Whitelist IP addresses (0.0.0.0/0)
- Use correct connection string format

### Razorpay Error
```
Error: Key ID is required
```

**Solution:**
- Check `RAZORPAY_KEY_ID` is set in backend
- Check `VITE_RAZORPAY_KEY` is set in frontend
- Use test keys (rzp_test_xxx) for development

### 502 Bad Gateway
**Solution:**
- Check backend logs
- Ensure `PORT` environment variable is set
- Railway/Render auto-assign port, use: `process.env.PORT || 5000`

### Images Not Uploading
**Solution:**
- Verify Cloudinary credentials
- Check file size (max 5MB)
- Check file type (jpg, png, gif, webp only)

---

## 📊 Monitoring

### Railway
- Dashboard → Metrics tab
- View CPU, Memory, Network usage
- Check logs in real-time

### Render
- Dashboard → Logs
- Metrics tab for performance
- Alerts for downtime

### Custom Logging
Backend uses Winston - logs stored in `/logs` directory:
- `combined.log` - All logs
- `error.log` - Errors only

---

## 🚀 Performance Tips

### 1. Enable Gzip Compression
Already enabled in `server.js` with `compression()`

### 2. Use CDN for Static Assets
Cloudinary handles this automatically

### 3. Database Indexing
Already implemented on User, Interest, Transaction models

### 4. Caching (Future)
Add Redis for:
- Session storage
- Frequently accessed data
- Rate limiting

### 5. Load Balancing (Scale)
- Railway: Auto-scales with usage
- Render: Manual scaling in plan settings
- Add multiple instances for high traffic

---

## 💰 Cost Estimates

### Free Tier Limits

**Railway:**
- $5 credit/month (≈ 500 hours)
- Good for 1000+ users/month

**Render:**
- Free tier with limitations
- Spins down after 15min inactivity
- $7/month for always-on

**MongoDB Atlas:**
- 512MB storage (free)
- Good for 10,000+ users

**Cloudinary:**
- 25GB bandwidth/month (free)
- ~50,000 image views/month

**Razorpay:**
- No setup fees
- 2% transaction fee
- First ₹50,000 free

### Scaling Costs

**For 10,000 active users:**
- Backend: $25/month (Railway/Render)
- Database: $9/month (MongoDB Atlas M10)
- Storage: $29/month (Cloudinary Plus)
- **Total: ~$63/month**

---

## 🔐 Security Checklist

Before going live:

- [ ] Change all JWT secrets to strong random strings
- [ ] Enable HTTPS only (Railway/Render auto-provide)
- [ ] Set up proper CORS origins
- [ ] Use environment variables (never commit secrets)
- [ ] Enable MongoDB IP whitelist
- [ ] Set up rate limiting (already configured)
- [ ] Enable Helmet security headers (already configured)
- [ ] Add input validation (already configured)
- [ ] Set up error logging (Winston already configured)
- [ ] Use Razorpay webhook signatures
- [ ] Enable database backups
- [ ] Set up monitoring alerts

---

## 📧 Support

Deployment issues? 

1. Check Railway/Render logs
2. Test locally first: `npm run dev`
3. Verify all environment variables
4. Check CORS settings
5. Test API endpoints with Postman

---

## 🎉 You're Live!

Once deployed:

✅ Backend: `https://your-backend.railway.app`  
✅ Frontend: `https://vibe-link-nine.vercel.app`  
✅ Database: MongoDB Atlas  
✅ Storage: Cloudinary  
✅ Payments: Razorpay  

**Your VibeLink app is now live and ready for users! 🚀💜**

Test the complete flow:
1. Sign up → Email verification
2. Complete profile → Upload avatar
3. Submit verification → ID + selfie
4. Browse profiles → Send interest
5. Accept interest → Match notification
6. Purchase tokens → Razorpay payment

---

**Next Steps:**
- Add analytics (Google Analytics, Mixpanel)
- Set up error tracking (Sentry)
- Add admin dashboard
- Implement push notifications
- Add chat feature
- Launch marketing campaigns

**Good luck with your launch! 🎊**
