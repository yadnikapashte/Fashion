# Fast Fashion eCommerce Application

A professional, high-end fashion eCommerce platform built with Flask and SQLAlchemy, designed for modern aesthetics and seamless user experience.

## ✨ Features

- **🛍️ Elegant Catalog**: High-quality imagery with star-rating system and detailed product information.
- **🔐 Secure Authentication**: Custom Flask authentication with hashed passwords (replacing legacy Supabase Auth).
- **📂 User Profiles**: Personalized profile management and order history tracking.
- **🛒 Shopping Bag**: Intuitive cart system with direct checkout and local persistence.
- **🛡️ Admin Dashboard**: Full inventory and order management system with role-based access.
- **📧 Transactional Emails**: Order confirmations sent via Flask-Mail (Gmail SMTP).

## 🚀 Tech Stack

- **Backend**: Python 3.10 | Flask | Flask-SQLAlchemy | Flask-Mail
- **Database**: PostgreSQL (AWS RDS Ready) | SQLite (Local Development)
- **Frontend**: Vanilla JavaScript (ES6+) | Modern CSS3 (Glassmorphism & Flexbox/Grid)
- **Deployment**: AWS App Runner | Docker

## 🛠️ Local Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/yadnikapashte/Fashion.git
   cd Fashion
   ```

2. **Create a virtual environment**:
   ```bash
   python -m venv .venv
   source .venv/bin/activate  # On Windows: .venv\Scripts\activate
   ```

3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Environment Variables**:
   Create a `.env` file with the following:
   ```env
   SECRET_KEY=your-secret-key
   MAIL_USERNAME=your-email@gmail.com
   MAIL_PASSWORD=your-gmail-app-password
   ADMIN_EMAIL=admin@fastfashion.com
   ADMIN_PASSWORD=AdminPassword123
   # DATABASE_URL=postgresql://user:pass@host:port/dbname (For Production)
   ```

5. **Run the application**:
   ```bash
   python app.py
   ```
   *The database will be automatically initialized with sample products on the first run.*

## ☁️ AWS Deployment

This project is optimized for AWS:
- **Hosting**: Deploy via **AWS App Runner** using the provided `Dockerfile`.
- **Database**: Connect an **Amazon RDS (PostgreSQL)** instance by setting the `DATABASE_URL` environment variable.

## 📄 License
This project is for demonstration and portfolio purposes.
