let currentUser = null;
let authToken = null;

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    setupEventListeners();
});

function setupEventListeners() {
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('registerForm').addEventListener('submit', handleRegister);
}

function checkAuth() {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('currentUser');
    
    if (token && user) {
        authToken = token;
        currentUser = JSON.parse(user);
        document.getElementById('userName').textContent = currentUser.name;
        showDashboard();
    } else {
        showLoginModal();
    }
}

function showLoginModal() {
    const modal = new bootstrap.Modal(document.getElementById('loginModal'));
    modal.show();
}

function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    fetch('/api/auth/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
    })
    .then(response => response.json())
    .then(data => {
        if (data.token) {
            authToken = data.token;
            currentUser = data.user;
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            document.getElementById('userName').textContent = currentUser.name;
            bootstrap.Modal.getInstance(document.getElementById('loginModal')).hide();
            showDashboard();
            showAlert('Login successful!', 'success');
        } else {
            showAlert(data.message || 'Login failed!', 'danger');
        }
    })
    .catch(error => {
        console.error('Login error:', error);
        showAlert('Login failed!', 'danger');
    });
}

function handleRegister(e) {
    e.preventDefault();
    
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const role = document.getElementById('registerRole').value;
    
    fetch('/api/auth/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, email, password, role })
    })
    .then(response => response.json())
    .then(data => {
        if (data.user_id) {
            showAlert('Registration successful! Please login.', 'success');
            document.getElementById('register-tab').click();
            document.getElementById('registerForm').reset();
        } else {
            showAlert(data.message || 'Registration failed!', 'danger');
        }
    })
    .catch(error => {
        console.error('Registration error:', error);
        showAlert('Registration failed!', 'danger');
    });
}

function logout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    authToken = null;
    currentUser = null;
    showLoginModal();
}

function getAuthHeaders() {
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
    };
}

function showDashboard() {
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="row mb-4">
            <div class="col-md-12">
                <h2><i class="fas fa-tachometer-alt"></i> Dashboard</h2>
            </div>
        </div>
        <div class="row" id="dashboardStats">
            <div class="col-12 text-center">
                <div class="spinner-border" role="status">
                    <span class="visually-hidden">Loading...</span>
                </div>
            </div>
        </div>
    `;
    
    fetch('/api/dashboard/stats', {
        headers: getAuthHeaders()
    })
    .then(response => response.json())
    .then(stats => {
        const statsHtml = `
            <div class="col-md-3">
                <div class="card stats-card">
                    <div class="stats-number">${stats.total_rooms}</div>
                    <div class="stats-label">Total Rooms</div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="card stats-card">
                    <div class="stats-number status-available">${stats.available_rooms}</div>
                    <div class="stats-label">Available Rooms</div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="card stats-card">
                    <div class="stats-number status-occupied">${stats.occupied_rooms}</div>
                    <div class="stats-label">Occupied Rooms</div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="card stats-card">
                    <div class="stats-number">${stats.occupancy_rate.toFixed(1)}%</div>
                    <div class="stats-label">Occupancy Rate</div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card stats-card">
                    <div class="stats-number">${stats.total_bookings}</div>
                    <div class="stats-label">Total Bookings</div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card stats-card">
                    <div class="stats-number">${stats.confirmed_bookings}</div>
                    <div class="stats-label">Confirmed Bookings</div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card stats-card">
                    <div class="stats-number">${stats.total_guests}</div>
                    <div class="stats-label">Total Guests</div>
                </div>
            </div>
        `;
        document.getElementById('dashboardStats').innerHTML = statsHtml;
    })
    .catch(error => {
        console.error('Dashboard error:', error);
        showAlert('Failed to load dashboard data!', 'danger');
    });
}

function showRooms() {
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="row mb-4">
            <div class="col-md-8">
                <h2><i class="fas fa-bed"></i> Rooms Management</h2>
            </div>
            <div class="col-md-4 text-end">
                <button class="btn btn-primary" onclick="showAddRoomModal()">
                    <i class="fas fa-plus"></i> Add Room
                </button>
            </div>
        </div>
        <div class="row" id="roomsList">
            <div class="col-12 text-center">
                <div class="spinner-border" role="status">
                    <span class="visually-hidden">Loading...</span>
                </div>
            </div>
        </div>
    `;
    
    fetch('/api/rooms', {
        headers: getAuthHeaders()
    })
    .then(response => response.json())
    .then(rooms => {
        const roomsHtml = rooms.map(room => `
            <div class="col-md-4 mb-3">
                <div class="card room-card">
                    <div class="card-body">
                        <h5 class="card-title">Room ${room.room_number}</h5>
                        <p class="card-text">
                            <strong>Type:</strong> ${room.room_type}<br>
                            <strong>Price:</strong> $${room.price_per_night}/night<br>
                            <strong>Capacity:</strong> ${room.capacity} persons<br>
                            <strong>Status:</strong> <span class="badge status-${room.status}">${room.status}</span>
                        </p>
                        <div class="btn-group" role="group">
                            <button class="btn btn-sm btn-outline-primary" onclick="editRoom('${room._id}')">Edit</button>
                            <button class="btn btn-sm btn-outline-danger" onclick="deleteRoom('${room._id}')">Delete</button>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
        
        document.getElementById('roomsList').innerHTML = roomsHtml || '<div class="col-12"><p>No rooms found.</p></div>';
    })
    .catch(error => {
        console.error('Rooms error:', error);
        showAlert('Failed to load rooms!', 'danger');
    });
}

function showBookings() {
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="row mb-4">
            <div class="col-md-8">
                <h2><i class="fas fa-calendar-check"></i> Bookings Management</h2>
            </div>
            <div class="col-md-4 text-end">
                <button class="btn btn-primary" onclick="showAddBookingModal()">
                    <i class="fas fa-plus"></i> Add Booking
                </button>
            </div>
        </div>
        <div class="row" id="bookingsList">
            <div class="col-12 text-center">
                <div class="spinner-border" role="status">
                    <span class="visually-hidden">Loading...</span>
                </div>
            </div>
        </div>
    `;
    
    fetch('/api/bookings', {
        headers: getAuthHeaders()
    })
    .then(response => response.json())
    .then(bookings => {
        const bookingsHtml = bookings.map(booking => `
            <div class="col-md-6 mb-3">
                <div class="card booking-card">
                    <div class="card-body">
                        <h5 class="card-title">Booking #${booking._id.substring(0, 8)}</h5>
                        <p class="card-text">
                            <strong>Room ID:</strong> ${booking.room_id}<br>
                            <strong>Guest ID:</strong> ${booking.guest_id}<br>
                            <strong>Check-in:</strong> ${new Date(booking.check_in).toLocaleDateString()}<br>
                            <strong>Check-out:</strong> ${new Date(booking.check_out).toLocaleDateString()}<br>
                            <strong>Total:</strong> $${booking.total_amount}<br>
                            <strong>Status:</strong> <span class="badge bg-${booking.status === 'confirmed' ? 'success' : 'secondary'}">${booking.status}</span>
                        </p>
                        <div class="btn-group" role="group">
                            ${booking.status === 'confirmed' ? `<button class="btn btn-sm btn-outline-success" onclick="checkoutBooking('${booking._id}')">Checkout</button>` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
        
        document.getElementById('bookingsList').innerHTML = bookingsHtml || '<div class="col-12"><p>No bookings found.</p></div>';
    })
    .catch(error => {
        console.error('Bookings error:', error);
        showAlert('Failed to load bookings!', 'danger');
    });
}

function showGuests() {
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="row mb-4">
            <div class="col-md-8">
                <h2><i class="fas fa-users"></i> Guests Management</h2>
            </div>
            <div class="col-md-4 text-end">
                <button class="btn btn-primary" onclick="showAddGuestModal()">
                    <i class="fas fa-plus"></i> Add Guest
                </button>
            </div>
        </div>
        <div class="row" id="guestsList">
            <div class="col-12 text-center">
                <div class="spinner-border" role="status">
                    <span class="visually-hidden">Loading...</span>
                </div>
            </div>
        </div>
    `;
    
    fetch('/api/guests', {
        headers: getAuthHeaders()
    })
    .then(response => response.json())
    .then(guests => {
        const guestsHtml = guests.map(guest => `
            <div class="col-md-4 mb-3">
                <div class="card guest-card">
                    <div class="card-body">
                        <h5 class="card-title">${guest.name}</h5>
                        <p class="card-text">
                            <strong>Email:</strong> ${guest.email}<br>
                            <strong>Phone:</strong> ${guest.phone}<br>
                            <strong>Address:</strong> ${guest.address || 'N/A'}
                        </p>
                    </div>
                </div>
            </div>
        `).join('');
        
        document.getElementById('guestsList').innerHTML = guestsHtml || '<div class="col-12"><p>No guests found.</p></div>';
    })
    .catch(error => {
        console.error('Guests error:', error);
        showAlert('Failed to load guests!', 'danger');
    });
}

function showAlert(message, type) {
    const alertHtml = `
        <div class="alert alert-${type} alert-dismissible fade show" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    
    const mainContent = document.getElementById('mainContent');
    mainContent.insertAdjacentHTML('afterbegin', alertHtml);
    
    setTimeout(() => {
        const alert = mainContent.querySelector('.alert');
        if (alert) {
            bootstrap.Alert.getInstance(alert).close();
        }
    }, 5000);
}

function showAddRoomModal() {
    // Implementation for add room modal
    showAlert('Add Room functionality coming soon!', 'info');
}

function showAddBookingModal() {
    // Implementation for add booking modal
    showAlert('Add Booking functionality coming soon!', 'info');
}

function showAddGuestModal() {
    // Implementation for add guest modal
    showAlert('Add Guest functionality coming soon!', 'info');
}

function editRoom(roomId) {
    showAlert('Edit Room functionality coming soon!', 'info');
}

function deleteRoom(roomId) {
    if (confirm('Are you sure you want to delete this room?')) {
        fetch(`/api/rooms/${roomId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        })
        .then(response => response.json())
        .then(data => {
            showAlert('Room deleted successfully!', 'success');
            showRooms();
        })
        .catch(error => {
            console.error('Delete room error:', error);
            showAlert('Failed to delete room!', 'danger');
        });
    }
}

function checkoutBooking(bookingId) {
    if (confirm('Are you sure you want to checkout this booking?')) {
        fetch(`/api/bookings/${bookingId}/checkout`, {
            method: 'POST',
            headers: getAuthHeaders()
        })
        .then(response => response.json())
        .then(data => {
            showAlert('Checkout completed successfully!', 'success');
            showBookings();
        })
        .catch(error => {
            console.error('Checkout error:', error);
            showAlert('Failed to checkout!', 'danger');
        });
    }
}
