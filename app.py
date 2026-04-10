import os
from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from flask_mail import Mail, Message
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from functools import wraps
from datetime import datetime

app = Flask(__name__)

# ===============================
# SECURITY CONFIGURATION
# ===============================
app.secret_key = os.getenv("SECRET_KEY", "default-secret-key")

# ===============================
# DATABASE CONFIGURATION (AWS RDS / Local)
# ===============================
# ===============================
# MAIL CONFIGURATION
# ===============================
app.config['MAIL_SERVER'] = 'smtp.gmail.com'
app.config['MAIL_PORT'] = 587
app.config['MAIL_USE_TLS'] = True
app.config['MAIL_USERNAME'] = os.getenv("MAIL_USERNAME")
app.config['MAIL_PASSWORD'] = os.getenv("MAIL_PASSWORD")
app.config['MAIL_DEFAULT_SENDER'] = os.getenv("MAIL_USERNAME")
mail = Mail(app)

# ===============================
# DATABASE MODELS
# ===============================
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(128), nullable=False)
    role = db.Column(db.String(20), default='user')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class Profile(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    full_name = db.Column(db.String(100))
    phone_number = db.Column(db.String(20))
    address = db.Column(db.String(255))
    city = db.Column(db.String(100))
    zip_code = db.Column(db.String(20))
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class Product(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    price = db.Column(db.Integer, nullable=False)
    image = db.Column(db.String(255))

class Order(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    total_amount = db.Column(db.Integer, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    items = db.relationship('OrderItem', backref='order', lazy=True)

class OrderItem(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey('order.id'), nullable=False)
    product_id = db.Column(db.Integer)
    product_name = db.Column(db.String(100))
    price = db.Column(db.Integer)

# Create tables if they don't exist
with app.app_context():
    db.create_all()


# ===============================
# ADMIN CREDENTIALS
# ===============================
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "admin@fastfashion.com")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "AdminPassword123")

# ===============================
# AUTH DECORATORS
# ===============================
def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user' not in session:
            return redirect(url_for('login'))
        return f(*args, **kwargs)
    return decorated_function

def admin_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user' not in session:
            return redirect(url_for('login'))
        if session['user'].get('role') != 'admin':
            return redirect(url_for('shop'))
        return f(*args, **kwargs)
    return decorated_function

# ===============================
# ROUTES
# ===============================
@app.route('/')
def landing():
    return redirect(url_for('login'))

@app.route('/login')
def login():
    return render_template('login.html')

@app.route('/shop')
@login_required
def shop():
    return render_template('index.html')

@app.route('/products')
@login_required
def products():
    return render_template('products.html')

@app.route('/cart')
@login_required
def cart():
    return render_template('cart.html')

@app.route('/profile')
@login_required
def profile():
    return render_template('profile.html')

@app.route('/signup')
def signup():
    if 'user' in session:
        return redirect(url_for('shop'))
    return render_template('signup.html')

@app.route('/admin')
@admin_required
def admin():
    return redirect(url_for('admin_dashboard'))

@app.route('/admin/dashboard')
@admin_required
def admin_dashboard():
    return render_template('admin_dashboard.html')

@app.route('/admin/inventory')
@admin_required
def admin_inventory():
    return render_template('admin.html')

@app.route('/admin/orders')
@admin_required
def admin_orders():
    return render_template('admin_orders.html')

# ===============================
# LOGIN SESSION HANDLING
# ===============================
# ===============================
# AUTH APIS
# ===============================
@app.route('/api/signup', methods=['POST'])
def api_signup():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')
    full_name = data.get('full_name')
    phone_number = data.get('phone_number')

    if User.query.filter_by(email=email).first():
        return jsonify({"success": False, "message": "Email already exists"}), 400

    hashed_pw = generate_password_hash(password)
    new_user = User(email=email, password_hash=hashed_pw)
    db.session.add(new_user)
    db.session.commit()

    new_profile = Profile(user_id=new_user.id, full_name=full_name, phone_number=phone_number)
    db.session.add(new_profile)
    db.session.commit()

    return jsonify({"success": True, "message": "Account created! You can now sign in."})

@app.route('/api/login', methods=['POST'])
def api_login():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')

    # Hardcoded Admin Check
    if email == ADMIN_EMAIL and password == ADMIN_PASSWORD:
        user = User.query.filter_by(email=email).first()
        if not user:
            # Auto-create admin if not exists
            hashed_pw = generate_password_hash(password)
            user = User(email=email, password_hash=hashed_pw, role='admin')
            db.session.add(user)
            db.session.commit()
        
        session.permanent = True
        session['user'] = {'email': user.email, 'id': user.id, 'role': 'admin'}
        return jsonify({"success": True, "isAdmin": True})

    user = User.query.filter_by(email=email).first()
    if user and check_password_hash(user.password_hash, password):
        session.permanent = True
        session['user'] = {'email': user.email, 'id': user.id, 'role': user.role}
        return jsonify({"success": True, "isAdmin": (user.role == 'admin')})

    return jsonify({"success": False, "message": "Invalid email or password"}), 401

@app.route('/login-session', methods=['POST'])
def login_session():
    # Legacy support for script.js if needed, but we'll update script.js
    return api_login()

# ===============================
# LOGOUT
# ===============================
@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('login'))

# ===============================
# SEND ORDER CONFIRMATION MAIL
# ===============================
@app.route('/send-confirmation', methods=['POST'])
@login_required
def send_confirmation():
    data = request.get_json()
    user_email = data.get('email')
    order_id = data.get('orderId')
    total = data.get('total')

    if not user_email:
        return jsonify({"error": "Email is required"}), 400

    try:
        msg = Message(
            subject=f"Order Confirmed: #{str(order_id)[-4:]}",
            recipients=[user_email],
            body=f"""
Thank you for your purchase from Fast Fashion!

Order ID: {order_id}
Total Amount: ₹{total}

We are preparing your package for delivery.
"""
        )
        mail.send(msg)
        return jsonify({"success": True, "message": "Confirmation email sent."})
    except Exception as e:
        print(f"Error sending email: {e}")
        return jsonify({"success": False, "message": str(e)}), 500

# ===============================
# PRODUCT FETCHING
# ===============================
@app.route('/api/products')
def get_products():
    products = Product.query.all()
    product_list = [{
        "id": p.id,
        "name": p.name,
        "price": p.price,
        "image": p.image
    } for p in products]
    
    # Auto-populate if empty (First Run)
    if not product_list:
        sample_products = [
            Product(name="Ivory Silk Dress", price=12500, image="https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&q=80&w=800"),
            Product(name="Midnight Blazer", price=8900, image="https://images.unsplash.com/photo-1548126032-079a0fb0099d?auto=format&fit=crop&q=80&w=800"),
            Product(name="Tuscan Leather Bag", price=6200, image="https://images.unsplash.com/photo-1584917033950-65115ee2c18b?auto=format&fit=crop&q=80&w=800")
        ]
        db.session.bulk_save_objects(sample_products)
        db.session.commit()
        return get_products()
        
    return jsonify(product_list)

# ===============================
# PRODUCT MANAGEMENT (ADMIN)
# ===============================
@app.route('/api/products/add', methods=['POST'])
@admin_required
def add_product_api():
    data = request.get_json()
    name = data.get('name')
    price = data.get('price')
    image = data.get('image')
    
    new_product = Product(name=name, price=price, image=image)
    db.session.add(new_product)
    db.session.commit()
    return jsonify({"success": True, "message": "Product added."})

@app.route('/api/products/delete/<int:product_id>', methods=['DELETE'])
@admin_required
def delete_product_api(product_id):
    product = Product.query.get(product_id)
    if product:
        db.session.delete(product)
        db.session.commit()
        return jsonify({"success": True, "message": "Product removed."})
    return jsonify({"success": False, "message": "Product not found."}), 404

# ===============================
# BACKEND ORDER CREATION
# ===============================
@app.route('/api/create-order', methods=['POST'])
@login_required
def create_order():
    data = request.get_json()
    cart = data.get('cart', [])
    total = data.get('total', 0)
    user_id = session['user'].get('id')
    user_email = session['user'].get('email')

    if not cart:
        return jsonify({"success": False, "message": "Cart is empty"}), 400

    try:
        # 1. Insert Order
        new_order = Order(user_id=user_id, total_amount=total)
        db.session.add(new_order)
        db.session.commit()
        
        # 2. Insert Order Items
        for item in cart:
            order_item = OrderItem(
                order_id=new_order.id,
                product_id=item.get('id'),
                product_name=item.get('name'),
                price=item.get('price')
            )
            db.session.add(order_item)
            
        db.session.commit()
        
        return jsonify({
            "success": True, 
            "orderId": new_order.id,
            "email": user_email
        })

    except Exception as e:
        print(f"Backend Order Error: {e}")
        db.session.rollback()
        return jsonify({"success": False, "message": str(e)}), 500

# ===============================
# SESSION CHECK
# ===============================
@app.route('/session-check')
def session_check():
    if 'user' in session:
        return jsonify({"loggedIn": True, "user": session['user']})
    return jsonify({"loggedIn": False})

# ===============================
# MAIN ENTRY (ONLY FOR LOCAL)
# ===============================
if __name__ == '__main__':
    app.run(host="0.0.0.0", port=5000)