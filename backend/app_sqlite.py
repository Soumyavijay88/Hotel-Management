from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
import sqlite3
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv
import bcrypt
import jwt
from functools import wraps
import uuid

load_dotenv()

app = Flask(__name__, 
           template_folder=os.path.join(os.path.dirname(os.path.dirname(__file__)), 'templates'),
           static_folder=os.path.join(os.path.dirname(os.path.dirname(__file__)), 'static'))
CORS(app)
app.config['SECRET_KEY'] = os.getenv('JWT_SECRET_KEY')

# Database setup
DB_NAME = '../yourstay_hotel.db'

def get_db_connection():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn

def init_database():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Create users table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT DEFAULT 'staff',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Create rooms table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS rooms (
            id TEXT PRIMARY KEY,
            room_number TEXT UNIQUE NOT NULL,
            room_type TEXT NOT NULL,
            price_per_night REAL NOT NULL,
            capacity INTEGER NOT NULL,
            amenities TEXT,
            status TEXT DEFAULT 'available',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Create guests table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS guests (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            phone TEXT NOT NULL,
            address TEXT,
            id_proof TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Create bookings table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS bookings (
            id TEXT PRIMARY KEY,
            room_id TEXT NOT NULL,
            guest_id TEXT NOT NULL,
            check_in DATE NOT NULL,
            check_out DATE NOT NULL,
            total_amount REAL NOT NULL,
            status TEXT DEFAULT 'confirmed',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            check_out_time TIMESTAMP,
            FOREIGN KEY (room_id) REFERENCES rooms (id),
            FOREIGN KEY (guest_id) REFERENCES guests (id)
        )
    ''')
    
    conn.commit()
    conn.close()

def create_sample_data():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Check if admin user exists
    cursor.execute('SELECT COUNT(*) as count FROM users WHERE email = ?', ('admin@yourstay.com',))
    admin_count = cursor.fetchone()['count']
    
    if admin_count == 0:
        # Create admin user
        hashed_password = bcrypt.hashpw('admin123'.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        cursor.execute('''
            INSERT INTO users (id, name, email, password, role)
            VALUES (?, ?, ?, ?, ?)
        ''', (str(uuid.uuid4()), 'Admin User', 'admin@yourstay.com', hashed_password, 'admin'))
    
    # Check if rooms exist
    cursor.execute('SELECT COUNT(*) as count FROM rooms')
    room_count = cursor.fetchone()['count']
    
    if room_count == 0:
        # Create sample rooms
        rooms = [
            ('101', 'Single', 50.0, 1, 'WiFi,TV,AC', 'available'),
            ('102', 'Double', 80.0, 2, 'WiFi,TV,AC,Mini-bar', 'available'),
            ('201', 'Suite', 150.0, 4, 'WiFi,TV,AC,Mini-bar,Jacuzzi', 'available')
        ]
        
        for room in rooms:
            cursor.execute('''
                INSERT INTO rooms (id, room_number, room_type, price_per_night, capacity, amenities, status)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ''', (str(uuid.uuid4()), room[0], room[1], room[2], room[3], room[4], room[5]))
    
    conn.commit()
    conn.close()

# Initialize database on startup
init_database()
create_sample_data()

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
            conn = get_db_connection()
            cursor = conn.cursor()
            cursor.execute('SELECT * FROM users WHERE id = ?', (data['user_id'],))
            current_user = cursor.fetchone()
            conn.close()
            
            if not current_user:
                return jsonify({'message': 'Token is invalid!'}), 401
        except:
            return jsonify({'message': 'Token is invalid!'}), 401
        
        return f(dict(current_user), *args, **kwargs)
    
    return decorated

@app.route('/')
def index():
    return render_template('modern-index.html', hotel_name="YourStay")

@app.route('/test')
def test():
    return render_template('test.html')

@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json()
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Check if user already exists
    cursor.execute('SELECT COUNT(*) as count FROM users WHERE email = ?', (data['email'],))
    if cursor.fetchone()['count'] > 0:
        conn.close()
        return jsonify({'message': 'User already exists!'}), 400
    
    # Create new user
    hashed_password = bcrypt.hashpw(data['password'].encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    user_id = str(uuid.uuid4())
    
    cursor.execute('''
        INSERT INTO users (id, name, email, password, role)
        VALUES (?, ?, ?, ?, ?)
    ''', (user_id, data['name'], data['email'], hashed_password, data.get('role', 'staff')))
    
    conn.commit()
    conn.close()
    
    return jsonify({'message': 'User created successfully!', 'user_id': user_id}), 201

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json()
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('SELECT * FROM users WHERE email = ?', (data['email'],))
    user = cursor.fetchone()
    conn.close()
    
    if user and bcrypt.checkpw(data['password'].encode('utf-8'), user['password'].encode('utf-8')):
        token = jwt.encode({
            'user_id': user['id'],
            'exp': datetime.utcnow() + timedelta(hours=24)
        }, app.config['SECRET_KEY'], algorithm="HS256")
        
        return jsonify({
            'token': token,
            'user': {
                'id': user['id'],
                'name': user['name'],
                'email': user['email'],
                'role': user['role']
            }
        }), 200
    
    return jsonify({'message': 'Invalid credentials!'}), 401

@app.route('/api/rooms', methods=['GET'])
@token_required
def get_rooms(current_user):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM rooms')
    rooms = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return jsonify(rooms), 200

@app.route('/api/rooms', methods=['POST'])
@token_required
def create_room(current_user):
    data = request.get_json()
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    room_id = str(uuid.uuid4())
    cursor.execute('''
        INSERT INTO rooms (id, room_number, room_type, price_per_night, capacity, amenities, status)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ''', (room_id, data['room_number'], data['room_type'], data['price_per_night'], 
          data['capacity'], ','.join(data.get('amenities', [])), data.get('status', 'available')))
    
    conn.commit()
    conn.close()
    
    # Return the created room
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM rooms WHERE id = ?', (room_id,))
    room = dict(cursor.fetchone())
    conn.close()
    
    return jsonify(room), 201

@app.route('/api/rooms/<room_id>', methods=['PUT'])
@token_required
def update_room(current_user, room_id):
    data = request.get_json()
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        UPDATE rooms 
        SET room_number = ?, room_type = ?, price_per_night = ?, capacity = ?, 
            amenities = ?, status = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
    ''', (data['room_number'], data['room_type'], data['price_per_night'], 
          data['capacity'], ','.join(data.get('amenities', [])), data.get('status', 'available'), room_id))
    
    conn.commit()
    conn.close()
    
    return jsonify({'message': 'Room updated successfully!'}), 200

@app.route('/api/rooms/<room_id>', methods=['DELETE'])
@token_required
def delete_room(current_user, room_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('DELETE FROM rooms WHERE id = ?', (room_id,))
    conn.commit()
    conn.close()
    
    return jsonify({'message': 'Room deleted successfully!'}), 200

@app.route('/api/guests', methods=['GET'])
@token_required
def get_guests(current_user):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM guests')
    guests = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return jsonify(guests), 200

@app.route('/api/guests', methods=['POST'])
@token_required
def create_guest(current_user):
    data = request.get_json()
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    guest_id = str(uuid.uuid4())
    cursor.execute('''
        INSERT INTO guests (id, name, email, phone, address, id_proof)
        VALUES (?, ?, ?, ?, ?, ?)
    ''', (guest_id, data['name'], data['email'], data['phone'], 
          data.get('address', ''), data.get('id_proof', '')))
    
    conn.commit()
    conn.close()
    
    # Return the created guest
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM guests WHERE id = ?', (guest_id,))
    guest = dict(cursor.fetchone())
    conn.close()
    
    return jsonify(guest), 201

@app.route('/api/bookings', methods=['GET'])
@token_required
def get_bookings(current_user):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM bookings')
    bookings = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return jsonify(bookings), 200

@app.route('/api/bookings', methods=['POST'])
@token_required
def create_booking(current_user):
    data = request.get_json()
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Check if room is available for the dates
    cursor.execute('''
        SELECT COUNT(*) as count FROM bookings 
        WHERE room_id = ? AND status = 'confirmed' AND 
        ((check_in <= ? AND check_out >= ?) OR (check_in <= ? AND check_out >= ?))
    ''', (data['room_id'], data['check_in'], data['check_in'], data['check_out'], data['check_out']))
    
    if cursor.fetchone()['count'] > 0:
        conn.close()
        return jsonify({'message': 'Room is not available for the selected dates!'}), 400
    
    # Create booking
    booking_id = str(uuid.uuid4())
    cursor.execute('''
        INSERT INTO bookings (id, room_id, guest_id, check_in, check_out, total_amount, status)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ''', (booking_id, data['room_id'], data['guest_id'], data['check_in'], 
          data['check_out'], data['total_amount'], data.get('status', 'confirmed')))
    
    # Update room status
    cursor.execute('UPDATE rooms SET status = ? WHERE id = ?', ('occupied', data['room_id']))
    
    conn.commit()
    conn.close()
    
    # Return the created booking
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM bookings WHERE id = ?', (booking_id,))
    booking = dict(cursor.fetchone())
    conn.close()
    
    return jsonify(booking), 201

@app.route('/api/bookings/<booking_id>/checkout', methods=['POST'])
@token_required
def checkout_booking(current_user, booking_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Get booking details
    cursor.execute('SELECT * FROM bookings WHERE id = ?', (booking_id,))
    booking = cursor.fetchone()
    
    if booking:
        # Update booking status
        cursor.execute('''
            UPDATE bookings 
            SET status = 'checked_out', check_out_time = CURRENT_TIMESTAMP 
            WHERE id = ?
        ''', (booking_id,))
        
        # Update room status
        cursor.execute('UPDATE rooms SET status = ? WHERE id = ?', ('available', booking['room_id']))
        
        conn.commit()
        conn.close()
        return jsonify({'message': 'Checkout completed successfully!'}), 200
    
    conn.close()
    return jsonify({'message': 'Booking not found!'}), 404

@app.route('/api/dashboard/stats', methods=['GET'])
@token_required
def get_dashboard_stats(current_user):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Get room statistics
    cursor.execute('SELECT COUNT(*) as total_rooms FROM rooms')
    total_rooms = cursor.fetchone()['total_rooms']
    
    cursor.execute('SELECT COUNT(*) as occupied_rooms FROM rooms WHERE status = ?', ('occupied',))
    occupied_rooms = cursor.fetchone()['occupied_rooms']
    
    available_rooms = total_rooms - occupied_rooms
    
    # Get booking statistics
    cursor.execute('SELECT COUNT(*) as total_bookings FROM bookings')
    total_bookings = cursor.fetchone()['total_bookings']
    
    cursor.execute('SELECT COUNT(*) as confirmed_bookings FROM bookings WHERE status = ?', ('confirmed',))
    confirmed_bookings = cursor.fetchone()['confirmed_bookings']
    
    # Get guest statistics
    cursor.execute('SELECT COUNT(*) as total_guests FROM guests')
    total_guests = cursor.fetchone()['total_guests']
    
    conn.close()
    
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
    app.run(debug=True, host='0.0.0.0', port=5002)
