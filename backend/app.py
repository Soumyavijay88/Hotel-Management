from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
from pymongo import MongoClient
from bson.objectid import ObjectId
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv
import bcrypt
import jwt
from functools import wraps

load_dotenv()

app = Flask(__name__, 
           template_folder=os.path.join(os.path.dirname(os.path.dirname(__file__)), 'templates'),
           static_folder=os.path.join(os.path.dirname(os.path.dirname(__file__)), 'static'))
CORS(app)
app.config['SECRET_KEY'] = os.getenv('JWT_SECRET_KEY')

# MongoDB connection
client = MongoClient(os.getenv('MONGODB_URI'))
db = client.yourstay_hotel

# Collections
rooms_collection = db.rooms
bookings_collection = db.bookings
guests_collection = db.guests
users_collection = db.users

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        if 'Authorization' in request.headers:
            token = request.headers['Authorization'].split(" ")[1]
        
        if not token:
            return jsonify({'message': 'Token is missing!'}), 401
        
        try:
            data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=["HS256"])
            current_user = users_collection.find_one({'_id': ObjectId(data['user_id'])})
            if not current_user:
                return jsonify({'message': 'Token is invalid!'}), 401
        except:
            return jsonify({'message': 'Token is invalid!'}), 401
        
        return f(current_user, *args, **kwargs)
    
    return decorated

@app.route('/')
def index():
    return render_template('index.html', hotel_name="YourStay")

@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json()
    
    if users_collection.find_one({'email': data['email']}):
        return jsonify({'message': 'User already exists!'}), 400
    
    hashed_password = bcrypt.hashpw(data['password'].encode('utf-8'), bcrypt.gensalt())
    
    user = {
        'name': data['name'],
        'email': data['email'],
        'password': hashed_password,
        'role': data.get('role', 'staff'),
        'created_at': datetime.now()
    }
    
    result = users_collection.insert_one(user)
    return jsonify({'message': 'User created successfully!', 'user_id': str(result.inserted_id)}), 201

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json()
    
    user = users_collection.find_one({'email': data['email']})
    
    if user and bcrypt.checkpw(data['password'].encode('utf-8'), user['password']):
        token = jwt.encode({
            'user_id': str(user['_id']),
            'exp': datetime.utcnow() + timedelta(hours=24)
        }, app.config['SECRET_KEY'], algorithm="HS256")
        
        return jsonify({
            'token': token,
            'user': {
                'id': str(user['_id']),
                'name': user['name'],
                'email': user['email'],
                'role': user['role']
            }
        }), 200
    
    return jsonify({'message': 'Invalid credentials!'}), 401

@app.route('/api/rooms', methods=['GET'])
@token_required
def get_rooms(current_user):
    rooms = list(rooms_collection.find({}))
    for room in rooms:
        room['_id'] = str(room['_id'])
    return jsonify(rooms), 200

@app.route('/api/rooms', methods=['POST'])
@token_required
def create_room(current_user):
    data = request.get_json()
    
    room = {
        'room_number': data['room_number'],
        'room_type': data['room_type'],
        'price_per_night': data['price_per_night'],
        'capacity': data['capacity'],
        'amenities': data.get('amenities', []),
        'status': data.get('status', 'available'),
        'created_at': datetime.now()
    }
    
    result = rooms_collection.insert_one(room)
    room['_id'] = str(result.inserted_id)
    return jsonify(room), 201

@app.route('/api/rooms/<room_id>', methods=['PUT'])
@token_required
def update_room(current_user, room_id):
    data = request.get_json()
    
    update_data = {
        'room_number': data['room_number'],
        'room_type': data['room_type'],
        'price_per_night': data['price_per_night'],
        'capacity': data['capacity'],
        'amenities': data.get('amenities', []),
        'status': data.get('status', 'available'),
        'updated_at': datetime.now()
    }
    
    rooms_collection.update_one({'_id': ObjectId(room_id)}, {'$set': update_data})
    return jsonify({'message': 'Room updated successfully!'}), 200

@app.route('/api/rooms/<room_id>', methods=['DELETE'])
@token_required
def delete_room(current_user, room_id):
    rooms_collection.delete_one({'_id': ObjectId(room_id)})
    return jsonify({'message': 'Room deleted successfully!'}), 200

@app.route('/api/guests', methods=['GET'])
@token_required
def get_guests(current_user):
    guests = list(guests_collection.find({}))
    for guest in guests:
        guest['_id'] = str(guest['_id'])
    return jsonify(guests), 200

@app.route('/api/guests', methods=['POST'])
@token_required
def create_guest(current_user):
    data = request.get_json()
    
    guest = {
        'name': data['name'],
        'email': data['email'],
        'phone': data['phone'],
        'address': data.get('address', ''),
        'id_proof': data.get('id_proof', ''),
        'created_at': datetime.now()
    }
    
    result = guests_collection.insert_one(guest)
    guest['_id'] = str(result.inserted_id)
    return jsonify(guest), 201

@app.route('/api/bookings', methods=['GET'])
@token_required
def get_bookings(current_user):
    bookings = list(bookings_collection.find({}))
    for booking in bookings:
        booking['_id'] = str(booking['_id'])
        if 'room_id' in booking:
            booking['room_id'] = str(booking['room_id'])
        if 'guest_id' in booking:
            booking['guest_id'] = str(booking['guest_id'])
    return jsonify(bookings), 200

@app.route('/api/bookings', methods=['POST'])
@token_required
def create_booking(current_user):
    data = request.get_json()
    
    # Check if room is available for the dates
    existing_booking = bookings_collection.find_one({
        'room_id': ObjectId(data['room_id']),
        'status': 'confirmed',
        '$or': [
            {'$and': [
                {'check_in': {'$lte': datetime.strptime(data['check_in'], '%Y-%m-%d')}},
                {'check_out': {'$gte': datetime.strptime(data['check_in'], '%Y-%m-%d')}}
            ]},
            {'$and': [
                {'check_in': {'$lte': datetime.strptime(data['check_out'], '%Y-%m-%d')}},
                {'check_out': {'$gte': datetime.strptime(data['check_out'], '%Y-%m-%d')}}
            ]}
        ]
    })
    
    if existing_booking:
        return jsonify({'message': 'Room is not available for the selected dates!'}), 400
    
    booking = {
        'room_id': ObjectId(data['room_id']),
        'guest_id': ObjectId(data['guest_id']),
        'check_in': datetime.strptime(data['check_in'], '%Y-%m-%d'),
        'check_out': datetime.strptime(data['check_out'], '%Y-%m-%d'),
        'total_amount': data['total_amount'],
        'status': data.get('status', 'confirmed'),
        'created_at': datetime.now()
    }
    
    result = bookings_collection.insert_one(booking)
    
    # Update room status
    rooms_collection.update_one(
        {'_id': ObjectId(data['room_id'])},
        {'$set': {'status': 'occupied'}}
    )
    
    booking['_id'] = str(result.inserted_id)
    booking['room_id'] = str(booking['room_id'])
    booking['guest_id'] = str(booking['guest_id'])
    return jsonify(booking), 201

@app.route('/api/bookings/<booking_id>/checkout', methods=['POST'])
@token_required
def checkout_booking(current_user, booking_id):
    booking = bookings_collection.find_one({'_id': ObjectId(booking_id)})
    
    if booking:
        bookings_collection.update_one(
            {'_id': ObjectId(booking_id)},
            {'$set': {'status': 'checked_out', 'check_out_time': datetime.now()}}
        )
        
        rooms_collection.update_one(
            {'_id': booking['room_id']},
            {'$set': {'status': 'available'}}
        )
        
        return jsonify({'message': 'Checkout completed successfully!'}), 200
    
    return jsonify({'message': 'Booking not found!'}), 404

@app.route('/api/dashboard/stats', methods=['GET'])
@token_required
def get_dashboard_stats(current_user):
    total_rooms = rooms_collection.count_documents({})
    occupied_rooms = rooms_collection.count_documents({'status': 'occupied'})
    available_rooms = total_rooms - occupied_rooms
    
    total_bookings = bookings_collection.count_documents({})
    confirmed_bookings = bookings_collection.count_documents({'status': 'confirmed'})
    
    total_guests = guests_collection.count_documents({})
    
    stats = {
        'total_rooms': total_rooms,
        'occupied_rooms': occupied_rooms,
        'available_rooms': available_rooms,
        'total_bookings': total_bookings,
        'confirmed_bookings': confirmed_bookings,
        'total_guests': total_guests,
        'occupancy_rate': (occupied_rooms / total_rooms * 100) if total_rooms > 0 else 0
    }
    
    return jsonify(stats), 200

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5001)
