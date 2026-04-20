#!/usr/bin/env python3
"""
YourStay Hotel Management System - Startup Script
"""

import os
import sys
import subprocess
from pymongo import MongoClient
from dotenv import load_dotenv

def check_mongodb_connection():
    """Check if MongoDB is running and accessible"""
    try:
        load_dotenv()
        client = MongoClient(os.getenv('MONGODB_URI'))
        client.admin.command('ping')
        print("MongoDB connection: OK")
        return True
    except Exception as e:
        print(f"MongoDB connection error: {e}")
        print("Please ensure MongoDB is installed and running on localhost:27017")
        return False

def create_sample_data():
    """Create sample data for demonstration"""
    try:
        load_dotenv()
        client = MongoClient(os.getenv('MONGODB_URI'))
        db = client.yourstay_hotel
        
        # Create sample rooms
        rooms = [
            {
                'room_number': '101',
                'room_type': 'Single',
                'price_per_night': 50,
                'capacity': 1,
                'amenities': ['WiFi', 'TV', 'AC'],
                'status': 'available'
            },
            {
                'room_number': '102',
                'room_type': 'Double',
                'price_per_night': 80,
                'capacity': 2,
                'amenities': ['WiFi', 'TV', 'AC', 'Mini-bar'],
                'status': 'available'
            },
            {
                'room_number': '201',
                'room_type': 'Suite',
                'price_per_night': 150,
                'capacity': 4,
                'amenities': ['WiFi', 'TV', 'AC', 'Mini-bar', 'Jacuzzi'],
                'status': 'available'
            }
        ]
        
        # Insert sample rooms if they don't exist
        if db.rooms.count_documents({}) == 0:
            db.rooms.insert_many(rooms)
            print("Sample rooms created successfully")
        
        # Create sample admin user if no users exist
        if db.users.count_documents({}) == 0:
            import bcrypt
            hashed_password = bcrypt.hashpw('admin123'.encode('utf-8'), bcrypt.gensalt())
            admin_user = {
                'name': 'Admin User',
                'email': 'admin@yourstay.com',
                'password': hashed_password,
                'role': 'admin',
                'created_at': None
            }
            db.users.insert_one(admin_user)
            print("Sample admin user created (email: admin@yourstay.com, password: admin123)")
        
        print("Sample data setup completed")
        return True
        
    except Exception as e:
        print(f"Error creating sample data: {e}")
        return False

def start_application():
    """Start the Flask application"""
    try:
        print("Starting YourStay Hotel Management System...")
        print("Access the application at: http://localhost:5000")
        print("Press Ctrl+C to stop the application")
        print("-" * 50)
        
        # Change to backend directory and start the app
        os.chdir('backend')
        subprocess.run([sys.executable, 'app.py'])
        
    except KeyboardInterrupt:
        print("\nApplication stopped by user")
    except Exception as e:
        print(f"Error starting application: {e}")

def main():
    """Main startup function"""
    print("YourStay Hotel Management System - Startup")
    print("=" * 50)
    
    # Check MongoDB connection
    if not check_mongodb_connection():
        print("Exiting due to MongoDB connection failure")
        sys.exit(1)
    
    # Create sample data
    create_sample_data()
    
    # Start the application
    start_application()

if __name__ == "__main__":
    main()
