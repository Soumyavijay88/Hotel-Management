// Simple Authentication Fix for YourStay Hotel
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
    
    console.log('Checking auth - Token exists:', !!token, 'User exists:', !!user);
    
    if (token && user) {
        try {
            authToken = token;
            currentUser = JSON.parse(user);
            console.log('Auth check successful - User:', currentUser.name);
            document.getElementById('userName').textContent = currentUser.name;
            showDashboard();
        } catch (error) {
            console.error('Invalid stored data:', error);
            logout();
        }
    } else {
        console.log('No auth data found, showing login modal');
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
    
    // Show loading state
    const loginBtn = e.target.querySelector('button[type="submit"]');
    const originalText = loginBtn.innerHTML;
    loginBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Logging in...';
    loginBtn.disabled = true;
    
    fetch('/api/auth/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Login failed');
        }
        return response.json();
    })
    .then(data => {
        if (data.token && data.user) {
            authToken = data.token;
            currentUser = data.user;
            
            // Store in localStorage
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            // Update UI
            document.getElementById('userName').textContent = currentUser.name;
            
            // Hide modal and show dashboard
            const modal = bootstrap.Modal.getInstance(document.getElementById('loginModal'));
            modal.hide();
            
            showDashboard();
            
            // Show success message
            showAlert('Login successful! Welcome back, ' + currentUser.name, 'success');
        } else {
            showAlert('Login failed! Please check your credentials.', 'danger');
        }
    })
    .catch(error => {
        console.error('Login error:', error);
        showAlert('Login failed! Please try again.', 'danger');
    })
    .finally(() => {
        // Reset button
        loginBtn.innerHTML = originalText;
        loginBtn.disabled = false;
    });
}

function handleRegister(e) {
    e.preventDefault();
    
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const role = document.getElementById('registerRole').value;
    
    // Show loading state
    const registerBtn = e.target.querySelector('button[type="submit"]');
    const originalText = registerBtn.innerHTML;
    registerBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Registering...';
    registerBtn.disabled = true;
    
    fetch('/api/auth/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, email, password, role })
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Registration failed');
        }
        return response.json();
    })
    .then(data => {
        if (data.user_id) {
            showAlert('Registration successful! Please login with your new account.', 'success');
            
            // Switch to login tab
            document.getElementById('login-tab').click();
            document.getElementById('registerForm').reset();
            
            // Pre-fill email
            document.getElementById('loginEmail').value = email;
        } else {
            showAlert(data.message || 'Registration failed!', 'danger');
        }
    })
    .catch(error => {
        console.error('Registration error:', error);
        showAlert('Registration failed! Please try again.', 'danger');
    })
    .finally(() => {
        // Reset button
        registerBtn.innerHTML = originalText;
        registerBtn.disabled = false;
    });
}

function logout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    authToken = null;
    currentUser = null;
    showLoginModal();
    showAlert('Logged out successfully!', 'info');
}

function getAuthHeaders() {
    const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
    };
    console.log('Generated auth headers:', headers);
    console.log('Token length:', authToken ? authToken.length : 0);
    console.log('Token prefix:', authToken ? authToken.substring(0, 20) + '...' : 'None');
    return headers;
}

function showDashboard() {
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="row mb-4">
            <div class="col-12">
                <h1 class="display-4 fw-bold">
                    <i class="fas fa-crown text-warning"></i> Dashboard
                </h1>
                <p class="lead text-muted">Welcome back, ${currentUser.name}! Here's your hotel overview.</p>
            </div>
        </div>
        
        <div class="row mb-4" id="dashboardStats">
            <div class="col-12 text-center">
                <div class="spinner-border" role="status">
                    <span class="visually-hidden">Loading dashboard...</span>
                </div>
            </div>
        </div>
        
        <div class="row">
            <div class="col-lg-8 mb-4">
                <div class="card">
                    <div class="card-header">
                        <h5 class="mb-0"><i class="fas fa-chart-line"></i> Revenue Overview</h5>
                    </div>
                    <div class="card-body">
                        <canvas id="revenueChart" height="100"></canvas>
                    </div>
                </div>
            </div>
            
            <div class="col-lg-4 mb-4">
                <div class="card">
                    <div class="card-header">
                        <h5 class="mb-0"><i class="fas fa-bed"></i> Room Status</h5>
                    </div>
                    <div class="card-body">
                        <canvas id="roomStatusChart" height="200"></canvas>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    loadDashboardData();
}

function loadDashboardData() {
    console.log('Loading dashboard data...');
    console.log('Auth token available:', !!authToken);
    console.log('Auth headers:', getAuthHeaders());
    
    fetch('/api/dashboard/stats', {
        headers: getAuthHeaders()
    })
    .then(response => {
        console.log('Dashboard API response status:', response.status);
        console.log('Dashboard API response headers:', response.headers);
        
        if (!response.ok) {
            console.error('Dashboard API error response:', response.status, response.statusText);
            throw new Error(`Failed to load dashboard data: ${response.status} ${response.statusText}`);
        }
        return response.json();
    })
    .then(stats => {
        console.log('Dashboard data loaded successfully:', stats);
        displayDashboardStats(stats);
        initializeCharts(stats);
    })
    .catch(error => {
        console.error('Dashboard error:', error);
        showAlert('Failed to load dashboard data! Please try refreshing the page.', 'danger');
        
        // Show error state
        document.getElementById('dashboardStats').innerHTML = `
            <div class="col-12">
                <div class="alert alert-danger">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    Failed to load dashboard data. Please check your connection and try again.
                    <br><small>Error: ${error.message}</small>
                </div>
            </div>
        `;
    });
}

function displayDashboardStats(stats) {
    const statsHtml = `
        <div class="col-md-3 mb-3">
            <div class="stats-card">
                <div class="stats-number">${stats.total_rooms}</div>
                <div class="stats-label">Total Rooms</div>
            </div>
        </div>
        <div class="col-md-3 mb-3">
            <div class="stats-card">
                <div class="stats-number text-success">${stats.available_rooms}</div>
                <div class="stats-label">Available</div>
            </div>
        </div>
        <div class="col-md-3 mb-3">
            <div class="stats-card">
                <div class="stats-number text-danger">${stats.occupied_rooms}</div>
                <div class="stats-label">Occupied</div>
            </div>
        </div>
        <div class="col-md-3 mb-3">
            <div class="stats-card">
                <div class="stats-number text-warning">${stats.occupancy_rate.toFixed(1)}%</div>
                <div class="stats-label">Occupancy Rate</div>
            </div>
        </div>
        <div class="col-md-4 mb-3">
            <div class="stats-card">
                <div class="stats-number">${stats.total_bookings}</div>
                <div class="stats-label">Total Bookings</div>
            </div>
        </div>
        <div class="col-md-4 mb-3">
            <div class="stats-card">
                <div class="stats-number">${stats.confirmed_bookings}</div>
                <div class="stats-label">Confirmed</div>
            </div>
        </div>
        <div class="col-md-4 mb-3">
            <div class="stats-card">
                <div class="stats-number">${stats.total_guests}</div>
                <div class="stats-label">Total Guests</div>
            </div>
        </div>
    `;
    
    document.getElementById('dashboardStats').innerHTML = statsHtml;
}

function initializeCharts(stats) {
    // Revenue Chart
    const revenueCtx = document.getElementById('revenueChart').getContext('2d');
    new Chart(revenueCtx, {
        type: 'line',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            datasets: [{
                label: 'Revenue',
                data: [12000, 19000, 15000, 25000, 22000, 30000],
                borderColor: '#D4AF37',
                backgroundColor: 'rgba(212, 175, 55, 0.1)',
                borderWidth: 3,
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toLocaleString();
                        }
                    }
                }
            }
        }
    });
    
    // Room Status Chart
    const roomStatusCtx = document.getElementById('roomStatusChart').getContext('2d');
    new Chart(roomStatusCtx, {
        type: 'doughnut',
        data: {
            labels: ['Available', 'Occupied', 'Maintenance'],
            datasets: [{
                data: [stats.available_rooms, stats.occupied_rooms, 0],
                backgroundColor: ['#2E7D32', '#C62828', '#FF8F00'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

function showRooms() {
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="row mb-4">
            <div class="col-md-8">
                <h1 class="display-5 fw-bold">
                    <i class="fas fa-bed text-warning"></i> Rooms Management
                </h1>
                <p class="lead text-muted">Manage your hotel rooms and availability</p>
            </div>
            <div class="col-md-4 text-end">
                <button class="btn btn-primary btn-lg" onclick="showAddRoomModal()">
                    <i class="fas fa-plus"></i> Add New Room
                </button>
            </div>
        </div>
        
        <div class="row" id="roomsList">
            <div class="col-12 text-center">
                <div class="spinner-border" role="status">
                    <span class="visually-hidden">Loading rooms...</span>
                </div>
            </div>
        </div>
    `;
    
    loadRooms();
}

function loadRooms() {
    fetch('/api/rooms', {
        headers: getAuthHeaders()
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to load rooms');
        }
        return response.json();
    })
    .then(rooms => {
        const roomsHtml = rooms.map(room => `
            <div class="col-lg-4 col-md-6 mb-4">
                <div class="room-card">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start mb-3">
                            <div>
                                <h5 class="room-type">Room ${room.room_number}</h5>
                                <p class="text-muted mb-0">${room.room_type}</p>
                            </div>
                            <span class="badge bg-${room.status === 'available' ? 'success' : room.status === 'occupied' ? 'danger' : 'warning'}">
                                ${room.status}
                            </span>
                        </div>
                        
                        <div class="room-price mb-3">$${room.price_per_night}<small class="text-muted">/night</small></div>
                        
                        <div class="mb-3">
                            <div class="d-flex justify-content-between mb-2">
                                <span><i class="fas fa-users"></i> Capacity</span>
                                <span>${room.capacity} persons</span>
                            </div>
                        </div>
                        
                        <div class="btn-group w-100">
                            <button class="btn btn-outline-primary" onclick="editRoom('${room._id}')">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="btn btn-outline-danger" onclick="deleteRoom('${room._id}')">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
        
        document.getElementById('roomsList').innerHTML = roomsHtml || '<div class="col-12"><div class="alert alert-info">No rooms found. Add your first room to get started!</div></div>';
    })
    .catch(error => {
        console.error('Rooms error:', error);
        showAlert('Failed to load rooms!', 'danger');
        document.getElementById('roomsList').innerHTML = '<div class="col-12"><div class="alert alert-danger">Failed to load rooms. Please try again.</div></div>';
    });
}

function showBookings() {
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="row mb-4">
            <div class="col-md-8">
                <h1 class="display-5 fw-bold">
                    <i class="fas fa-calendar-check text-warning"></i> Bookings Management
                </h1>
                <p class="lead text-muted">Manage guest bookings and reservations</p>
            </div>
            <div class="col-md-4 text-end">
                <button class="btn btn-primary btn-lg" onclick="showAddBookingModal()">
                    <i class="fas fa-plus"></i> New Booking
                </button>
            </div>
        </div>
        
        <div class="row" id="bookingsList">
            <div class="col-12 text-center">
                <div class="spinner-border" role="status">
                    <span class="visually-hidden">Loading bookings...</span>
                </div>
            </div>
        </div>
    `;
    
    loadBookings();
}

function loadBookings() {
    fetch('/api/bookings', {
        headers: getAuthHeaders()
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to load bookings');
        }
        return response.json();
    })
    .then(bookings => {
        const bookingsHtml = bookings.map(booking => `
            <div class="col-lg-6 mb-4">
                <div class="booking-card">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start mb-3">
                            <div>
                                <h5 class="mb-1">Booking #${booking._id.substring(0, 8)}</h5>
                                <p class="text-muted mb-0">
                                    <i class="fas fa-bed"></i> Room ${booking.room_id} | 
                                    <i class="fas fa-user"></i> Guest ${booking.guest_id}
                                </p>
                            </div>
                            <span class="badge bg-${booking.status === 'confirmed' ? 'success' : 'secondary'}">
                                ${booking.status}
                            </span>
                        </div>
                        
                        <div class="row mb-3">
                            <div class="col-6">
                                <div class="d-flex align-items-center">
                                    <i class="fas fa-calendar-alt me-2 text-primary"></i>
                                    <div>
                                        <small class="text-muted">Check-in</small>
                                        <div class="fw-bold">${new Date(booking.check_in).toLocaleDateString()}</div>
                                    </div>
                                </div>
                            </div>
                            <div class="col-6">
                                <div class="d-flex align-items-center">
                                    <i class="fas fa-calendar-check me-2 text-success"></i>
                                    <div>
                                        <small class="text-muted">Check-out</small>
                                        <div class="fw-bold">${new Date(booking.check_out).toLocaleDateString()}</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <div class="d-flex justify-content-between align-items-center">
                            <div class="h4 mb-0 text-primary">$${booking.total_amount}</div>
                            <div class="btn-group">
                                ${booking.status === 'confirmed' ? 
                                    `<button class="btn btn-success btn-sm" onclick="checkoutBooking('${booking._id}')">
                                        <i class="fas fa-sign-out-alt"></i> Checkout
                                    </button>` : 
                                    '<span class="text-muted">Completed</span>'
                                }
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
        
        document.getElementById('bookingsList').innerHTML = bookingsHtml || '<div class="col-12"><div class="alert alert-info">No bookings found. Create your first booking to get started!</div></div>';
    })
    .catch(error => {
        console.error('Bookings error:', error);
        showAlert('Failed to load bookings!', 'danger');
        document.getElementById('bookingsList').innerHTML = '<div class="col-12"><div class="alert alert-danger">Failed to load bookings. Please try again.</div></div>';
    });
}

function showGuests() {
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="row mb-4">
            <div class="col-md-8">
                <h1 class="display-5 fw-bold">
                    <i class="fas fa-users text-warning"></i> Guests Management
                </h1>
                <p class="lead text-muted">Manage guest information and profiles</p>
            </div>
            <div class="col-md-4 text-end">
                <button class="btn btn-primary btn-lg" onclick="showAddGuestModal()">
                    <i class="fas fa-user-plus"></i> Add Guest
                </button>
            </div>
        </div>
        
        <div class="row" id="guestsList">
            <div class="col-12 text-center">
                <div class="spinner-border" role="status">
                    <span class="visually-hidden">Loading guests...</span>
                </div>
            </div>
        </div>
    `;
    
    loadGuests();
}

function loadGuests() {
    fetch('/api/guests', {
        headers: getAuthHeaders()
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to load guests');
        }
        return response.json();
    })
    .then(guests => {
        const guestsHtml = guests.map(guest => `
            <div class="col-lg-4 col-md-6 mb-4">
                <div class="guest-card">
                    <div class="card-body text-center">
                        <div class="mb-3">
                            <div class="rounded-circle bg-primary d-inline-flex align-items-center justify-content-center" style="width: 80px; height: 80px;">
                                <i class="fas fa-user fa-2x text-white"></i>
                            </div>
                        </div>
                        
                        <h5 class="mb-1">${guest.name}</h5>
                        <p class="text-muted mb-3">${guest.email}</p>
                        
                        <div class="text-start mb-3">
                            <div class="mb-2">
                                <i class="fas fa-phone text-primary me-2"></i>
                                ${guest.phone}
                            </div>
                            <div class="mb-2">
                                <i class="fas fa-home text-info me-2"></i>
                                ${guest.address || 'No address provided'}
                            </div>
                        </div>
                        
                        <div class="btn-group w-100">
                            <button class="btn btn-outline-primary" onclick="viewGuestDetails('${guest._id}')">
                                <i class="fas fa-eye"></i> View
                            </button>
                            <button class="btn btn-outline-secondary" onclick="editGuest('${guest._id}')">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
        
        document.getElementById('guestsList').innerHTML = guestsHtml || '<div class="col-12"><div class="alert alert-info">No guests found. Add your first guest to get started!</div></div>';
    })
    .catch(error => {
        console.error('Guests error:', error);
        showAlert('Failed to load guests!', 'danger');
        document.getElementById('guestsList').innerHTML = '<div class="col-12"><div class="alert alert-danger">Failed to load guests. Please try again.</div></div>';
    });
}

function showAlert(message, type) {
    const alertHtml = `
        <div class="alert alert-${type} alert-dismissible fade show position-fixed top-0 end-0 m-3" style="z-index: 9999;">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', alertHtml);
    
    setTimeout(() => {
        const alert = document.querySelector('.alert');
        if (alert) {
            bootstrap.Alert.getInstance(alert).close();
        }
    }, 5000);
}

// Placeholder functions
function showAddRoomModal() {
    showAlert('Add Room functionality coming soon!', 'info');
}

function showAddBookingModal() {
    showAlert('Add Booking functionality coming soon!', 'info');
}

function showAddGuestModal() {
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
        .then(response => {
            if (!response.ok) {
                throw new Error('Failed to delete room');
            }
            return response.json();
        })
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
        .then(response => {
            if (!response.ok) {
                throw new Error('Failed to checkout');
            }
            return response.json();
        })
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

function viewGuestDetails(guestId) {
    showAlert('Guest details view coming soon!', 'info');
}

function editGuest(guestId) {
    showAlert('Edit Guest functionality coming soon!', 'info');
}
