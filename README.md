# YourStay Hotel Management System

A comprehensive hotel management system built with Python Flask backend and MongoDB database.

## Features

- **User Authentication**: Secure login and registration system with JWT tokens
- **Room Management**: Add, edit, delete rooms with status tracking
- **Booking Management**: Create and manage room bookings with availability checking
- **Guest Management**: Manage guest information and details
- **Dashboard**: Real-time statistics and occupancy rates
- **Responsive Design**: Modern UI built with Bootstrap 5

## Technology Stack

- **Backend**: Python Flask
- **Database**: MongoDB
- **Frontend**: HTML5, CSS3, JavaScript, Bootstrap 5
- **Authentication**: JWT (JSON Web Tokens)
- **Security**: bcrypt for password hashing

## Prerequisites

- Python 3.8 or higher
- MongoDB installed and running
- pip (Python package manager)

## Installation

1. **Clone the repository** (or navigate to the project directory):
   ```bash
   cd /Users/soumyavijay/Hotelmanagementsystem
   ```

2. **Install Python dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

3. **Set up MongoDB**:
   - Make sure MongoDB is installed and running on your system
   - The application will connect to `mongodb://localhost:27017/yourstay_hotel`
   - You can modify the MongoDB URI in the `.env` file if needed

4. **Environment Configuration**:
   - The `.env` file is already configured with default settings
   - You can modify the JWT secret key and other settings as needed

## Running the Application

1. **Start the Flask application**:
   ```bash
   python backend/app.py
   ```

2. **Access the application**:
   - Open your web browser and go to: `http://localhost:5001`
   - The application will start with the login modal

## Default Setup

- **Hotel Name**: YourStay
- **Database**: yourstay_hotel
- **Port**: 5001

## Usage

1. **First Time Setup**:
   - Register a new user account using the registration tab
   - Choose between "admin" or "staff" role
   - Login with your credentials

2. **Dashboard**:
   - View real-time statistics
   - Monitor room occupancy
   - Track bookings and guests

3. **Room Management**:
   - Add new rooms with details (number, type, price, capacity)
   - Edit existing room information
   - Delete rooms when necessary
   - Track room status (available, occupied, maintenance)

4. **Booking Management**:
   - Create new bookings with guest and room assignments
   - Check-in and check-out functionality
   - Automatic availability checking
   - Booking status tracking

5. **Guest Management**:
   - Add guest information
   - View guest details and booking history
   - Manage guest profiles

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login

### Rooms
- `GET /api/rooms` - Get all rooms
- `POST /api/rooms` - Create new room
- `PUT /api/rooms/<id>` - Update room
- `DELETE /api/rooms/<id>` - Delete room

### Bookings
- `GET /api/bookings` - Get all bookings
- `POST /api/bookings` - Create new booking
- `POST /api/bookings/<id>/checkout` - Checkout booking

### Guests
- `GET /api/guests` - Get all guests
- `POST /api/guests` - Create new guest

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics

## Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Protected API endpoints
- CORS configuration
- Input validation

## Project Structure

```
Hotelmanagementsystem/
    backend/
        app.py                 # Main Flask application
    static/
        css/
            style.css          # Custom styles
        js/
            app.js             # Frontend JavaScript
    templates/
        index.html             # Main HTML template
    requirements.txt          # Python dependencies
    .env                      # Environment variables
    README.md                 # This file
```

## Troubleshooting

1. **MongoDB Connection Issues**:
   - Ensure MongoDB is running on localhost:27017
   - Check the MongoDB URI in the .env file
   - Verify MongoDB service status

2. **Port Already in Use**:
   - Change the port in the .env file
   - Kill any existing process using port 5000

3. **Import Errors**:
   - Ensure all requirements are installed: `pip install -r requirements.txt`
   - Check Python version compatibility

## Development

To extend or modify the system:

1. **Add new features**: Create new API endpoints in `backend/app.py`
2. **Modify UI**: Update templates and static files
3. **Database changes**: Modify MongoDB collections structure
4. **Authentication**: Update JWT settings and user roles

## License

This project is for educational and demonstration purposes.

## Support

For any issues or questions, please check the troubleshooting section or review the code documentation.
