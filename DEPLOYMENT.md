# 🚀 AeroLogix Nova - Vercel Deployment Guide

## 🌐 **Quick Deploy to Vercel**

### **Option 1: One-Click Deploy**
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/Praveen-ece/aerologix-nova&project-name=aerologix-nova&repository-name=aerologix-nova)

### **Option 2: Manual Deployment**

#### **1. Install Vercel CLI**
```bash
npm install -g vercel
```

#### **2. Login to Vercel**
```bash
vercel login
```

#### **3. Deploy from Repository**
```bash
git clone https://github.com/Praveen-ece/aerologix-nova.git
cd aerologix-nova
vercel
```

## ⚙️ **Environment Variables Setup**

Add these environment variables in your Vercel dashboard:

### **Required Variables**
```env
NODE_ENV=production
JWT_SECRET=your-super-secure-jwt-secret-key-here
VERCEL=true
```

### **Optional Database Variables (for full functionality)**
```env
DATABASE_URL=postgresql://user:password@host:port/database
DB_HOST=your-database-host
DB_PORT=5432
DB_USER=your-database-user
DB_PASSWORD=your-database-password
DB_NAME=aerologix_nova
```

## 🗄️ **Database Options**

### **Option 1: PlanetScale (Recommended)**
1. Create account at [planetscale.com](https://planetscale.com)
2. Create new database: `aerologix-nova`
3. Get connection string
4. Add to Vercel environment variables

### **Option 2: Supabase**
1. Create account at [supabase.com](https://supabase.com)
2. Create new project
3. Get PostgreSQL connection string
4. Add to Vercel environment variables

### **Option 3: Mock Mode (Demo)**
- No database required
- System runs with in-memory demo data
- Perfect for testing and demonstrations

## 🎯 **Deployment URLs**

After successful deployment:
- **Frontend**: `https://your-app-name.vercel.app`
- **Backend API**: `https://your-app-name.vercel.app/api`
- **Health Check**: `https://your-app-name.vercel.app/api/health`

## 🔐 **Default Login**
```
Username: admin
Password: admin123
```

## 🛠️ **Local Development**

```bash
# Start backend
cd backend-node
npm install
npm start

# Start frontend  
cd frontend
npm install
npm start
```

## 📝 **Deployment Checklist**

- ✅ Repository pushed to GitHub
- ✅ Vercel account created
- ✅ Environment variables configured
- ✅ Database connected (or mock mode enabled)
- ✅ Domain configured (optional)
- ✅ SSL certificate active

## 🚨 **Troubleshooting**

### **Build Fails**
- Check Node.js version (18.x recommended)
- Verify all dependencies are installed
- Check build logs in Vercel dashboard

### **API Not Working**
- Verify environment variables
- Check function logs in Vercel dashboard
- Test health endpoint: `/api/health`

### **Database Connection Issues**
- Verify connection string format
- Check database credentials
- Test with mock mode first

## 🎮 **Testing Deployment**

1. Visit your deployed URL
2. Login with admin/admin123
3. Check Dashboard → Fleet Status
4. Test Flight Control Panel
5. Create test delivery order

## 🔄 **Updates & Redeployment**

```bash
# Make changes
git add .
git commit -m "Update message"
git push origin main

# Vercel auto-deploys on push
# Check deployment status in dashboard
```

## 🌟 **Features Available**

- ✅ **Full Flight Control System**
- ✅ **Autonomous Delivery**  
- ✅ **Real-Time Tracking**
- ✅ **Fleet Management**
- ✅ **Emergency Protocols**
- ✅ **Mobile Responsive UI**
- ✅ **PWA Support**

---

**🎯 Your AeroLogix Nova system is now ready for global deployment!** 🚁✨