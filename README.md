# 💰 Money Collecting Chart — with Auth & Cloud Database

A full-stack web app for tracking your daily money saving challenge.  
Built with vanilla HTML/CSS/JS + Vercel Serverless Functions + Vercel KV (Redis) database.

---

## ✨ Features

- 🔐 **User Registration** — Unique User ID + @gmail.com email + password
- 🔑 **Login / Logout** — Session cached for 30 days (no re-login needed)
- 🗝️ **Forgot Password** — Enter User ID + Email → shows your password
- 🚀 **Survey System** — Pick start date + duration (1 Month / 6 Months / 1 Year)
- 📊 **Interactive Grid** — Tap numbers to cross them off as you add money
- 🔔 **Smart Notifications** — Date-based! Shows exactly which days you missed and how many boxes to cut to cover up
- 💾 **Cloud Database** — All data stored in Vercel KV (persists across devices)
- 📤 **Export** — Download summary as text file
- 🗑️ **Delete Survey** — With confirmation popup
- 📱 **Responsive** — Works on mobile & desktop

---

## 🚀 Deploy to Vercel (Step by Step)

### Step 1: Push to GitHub

```bash
git init
git add .
git commit -m "Money Collecting Chart with Auth"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/money-collecting-chart.git
git push -u origin main
```

### Step 2: Import to Vercel

1. Go to **[vercel.com](https://vercel.com)** → Sign in with GitHub
2. Click **"Add New Project"**
3. Import your repository
4. Framework Preset: **Other**
5. **Don't deploy yet!** → First add the KV database

### Step 3: Add Vercel KV Database

1. In your Vercel project dashboard, go to **"Storage"** tab
2. Click **"Create Database"**
3. Select **"KV"** (Redis)
4. Choose a name (e.g., `money-chart-kv`)
5. Click **"Create"**
6. Make sure it's connected to your project

> ⚡ This automatically injects `KV_REST_API_URL` and `KV_REST_API_TOKEN` environment variables

### Step 4: Deploy!

1. Go back to **"Deployments"** tab
2. Click **"Redeploy"** on the latest deployment (to pick up the KV connection)
3. Your site is live! 🎉

---

## 🔧 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML + CSS + Vanilla JS |
| Backend | Vercel Serverless Functions (Node.js) |
| Database | Vercel KV (Upstash Redis) |
| Hosting | Vercel (free tier) |

---

## 📁 Project Structure

```
money-chart/
├── api/
│   ├── auth.js          ← Register, Login, Logout, Forgot Password, Session Check
│   └── data.js          ← Save, Load, Delete chart data
├── index.html           ← Full SPA (all screens + logic)
├── vercel.json          ← Routing config
├── package.json         ← Dependencies (@vercel/kv)
└── README.md
```

---

## 🔒 Security Note

This is a personal project with simple auth. Passwords are stored as-is (no hashing) since the user requested a "forgot password = show password" feature. For production use, consider adding proper password hashing with bcrypt.
