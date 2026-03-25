# Belimaa — Multi-Page Website

## 🏗️ Project Structure

```
belimaa-multipage/
│
├── frontend/
│   ├── index.html        ← Home page
│   ├── product.html      ← Products page
│   ├── about.html        ← About Us page
│   ├── contact.html      ← Contact page
│   ├── login.html        ← Login page
│   ├── register.html     ← Registration page
│   ├── css/
│   │   └── style.css     ← Shared styles
│   ├── js/
│   │   └── shared.js     ← Shared JavaScript
│   └── images/
│
├── backend/
│   ├── server.js         ← Express server + API
│   ├── package.json
│   └── package-lock.json
│
├── database/
│   └── belimaa.db        ← SQLite database (auto-created)
│
└── README.md
```

## 🚀 Quick Start

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Start the Server
```bash
node server.js
```

### 3. Open in Browser
Visit: **http://localhost:3000**

## 📋 Pages

| Page | URL | Description |
|------|-----|-------------|
| Home | `/` or `/index.html` | Landing page with hero section |
| Products | `/product.html` | Product catalog from database |
| About | `/about.html` | Company information |
| Contact | `/contact.html` | Contact form with enquiry API |
| Login | `/login.html` | User authentication |
| Register | `/register.html` | New user registration |

## 🔐 Authentication

- **Register**: Name, Email, Password, Confirm Password
- **Login**: Email, Password
- Passwords hashed with bcrypt
- JWT tokens for session management
- Stored in SQLite database

## 🔑 Admin Panel
- URL: `http://localhost:3000/admin.html`
- Default: `admin@belimaa.in` / `Belimaa@Admin2025`

## 🛠️ Tech Stack
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Backend**: Node.js + Express
- **Database**: SQLite (via better-sqlite3)
- **Auth**: bcryptjs + jsonwebtoken
- **Fonts**: Playfair Display + Space Grotesk (Google Fonts)
