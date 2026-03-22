from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from flask_cors import CORS
from datetime import datetime

app = Flask(__name__)
CORS(app) 
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///canteen.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)

# --- MODELS ---
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(128), nullable=False)
    role = db.Column(db.String(20), nullable=False, default='student')
    college_id = db.Column(db.Integer, nullable=True) 

class MenuItem(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.String(200))
    price = db.Column(db.Float, nullable=False)
    is_available = db.Column(db.Boolean, default=True)
    college_id = db.Column(db.Integer, nullable=False)
    category = db.Column(db.String(50), default='Snacks') # NEW: For food app vibes

class Order(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    items_summary = db.Column(db.String(255), nullable=False)
    total_amount = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), nullable=False, default='pending')
    pickup_time = db.Column(db.String(50), nullable=False) 
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

with app.app_context(): db.create_all()

# --- CANTEEN STATUS ---
canteen_status = {"is_open": False}

@app.route('/canteen/status', methods=['GET', 'POST'])
def manage_status():
    if request.method == 'POST':
        canteen_status['is_open'] = request.json.get('is_open', False)
        return jsonify({"message": "Status updated"})
    return jsonify(canteen_status)

# --- APIs ---
@app.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    if User.query.filter_by(email=data['email']).first(): return jsonify({"error": "Email registered"}), 400
    new_user = User(username=data['username'], email=data['email'], password_hash=generate_password_hash(data['password']), role=data.get('role', 'student'), college_id=data.get('college_id', 1))
    db.session.add(new_user)
    db.session.commit()
    return jsonify({"message": "Registered!"}), 201

@app.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    user = User.query.filter_by(email=data['email']).first()
    if user and check_password_hash(user.password_hash, data['password']):
        return jsonify({"message": "Login successful!", "user_id": user.id, "username": user.username, "role": user.role, "college_id": user.college_id}), 200
    return jsonify({"error": "Invalid email/password"}), 401

@app.route('/menu', methods=['GET', 'POST'])
def menu_api():
    if request.method == 'GET':
        items = MenuItem.query.filter_by(college_id=request.args.get('college_id', 1)).all()
        return jsonify({"menu": [{"id": i.id, "name": i.name, "description": i.description, "price": i.price, "is_available": i.is_available, "category": i.category} for i in items]}), 200
    
    data = request.get_json()
    db.session.add(MenuItem(name=data['name'], description=data.get('description', ''), price=data['price'], is_available=data.get('is_available', True), category=data.get('category', 'Snacks'), college_id=data.get('college_id', 1)))
    db.session.commit()
    return jsonify({"message": "Item added!"}), 201

@app.route('/menu/<int:item_id>', methods=['PUT'])
def update_menu(item_id):
    item = MenuItem.query.get(item_id)
    if 'is_available' in request.json: item.is_available = request.json['is_available']
    db.session.commit()
    return jsonify({"message": "Updated!"}), 200

@app.route('/orders', methods=['GET', 'POST'])
def orders_api():
    if request.method == 'POST':
        data = request.get_json()
        new_order = Order(user_id=data['user_id'], items_summary=data['items_summary'], total_amount=data['total_amount'], pickup_time=data.get('pickup_time', 'ASAP'))
        db.session.add(new_order)
        db.session.commit()
        return jsonify({"message": "Order placed!", "order_id": new_order.id}), 201
    
    user_id, role = request.args.get('user_id'), request.args.get('role', 'student')
    fetch_all = request.args.get('all', 'false') == 'true' # For analytics
    
    if role == 'student' and user_id:
        orders = Order.query.filter_by(user_id=user_id).order_by(Order.created_at.desc()).all()
    else:
        if fetch_all: orders = Order.query.all()
        else: orders = Order.query.filter(Order.status != 'completed').order_by(Order.pickup_time).all()
        
    return jsonify({"orders": [{"id": o.id, "user_id": o.user_id, "items_summary": o.items_summary, "total_amount": o.total_amount, "status": o.status, "pickup_time": o.pickup_time, "date": o.created_at.strftime("%d %b, %I:%M %p")} for o in orders]}), 200

@app.route('/orders/<int:order_id>', methods=['PUT'])
def update_order(order_id):
    order = Order.query.get(order_id)
    if 'status' in request.json: order.status = request.json['status']
    db.session.commit()
    return jsonify({"message": "Updated!"}), 200# ==========================================
# --- COLLEGE ADMIN APIs (NEW) ---
# ==========================================

# 1. Fetch All Users (Students & Staff)
@app.route('/admin/users', methods=['GET'])
def get_users():
    college_id = request.args.get('college_id', 1)
    users = User.query.filter_by(college_id=college_id).all()
    user_list = [{"id": u.id, "username": u.username, "email": u.email, "role": u.role} for u in users]
    return jsonify({"users": user_list}), 200

# 2. Update User Role (E.g., Make a student a staff member)
@app.route('/admin/users/<int:user_id>', methods=['PUT'])
def update_user_role(user_id):
    user = User.query.get(user_id)
    if not user: return jsonify({"error": "User not found"}), 404
    
    if 'role' in request.json: 
        user.role = request.json['role']
    db.session.commit()
    return jsonify({"message": f"User role updated to {user.role}!"}), 200

# 3. Permanently Delete a Menu Item
@app.route('/menu/<int:item_id>', methods=['DELETE'])
def delete_menu_item(item_id):
    item = MenuItem.query.get(item_id)
    if not item: return jsonify({"error": "Item not found"}), 404
    
    db.session.delete(item)
    db.session.commit()
    return jsonify({"message": "Item permanently deleted!"}), 200



if __name__ == '__main__':
    # host='0.0.0.0' is REQUIRED to access from mobile on the same WiFi
    app.run(debug=True, host='0.0.0.0', port=5000)