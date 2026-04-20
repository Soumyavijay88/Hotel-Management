// YourStay Hotel - Premium Modern JavaScript
let currentUser = null;
let authToken = null;
let currentTheme = 'light';

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    checkAuth();
    setupEventListeners();
    initializeTheme();
    addAnimations();
}

function setupEventListeners() {
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('registerForm').addEventListener('submit', handleRegister);
}

function initializeTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
}

function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    currentTheme = theme;
    localStorage.setItem('theme', theme);
    
    const themeIcon = document.getElementById('themeIcon');
    const themeText = document.getElementById('themeText');
    
    if (theme === 'dark') {
        themeIcon.className = 'fas fa-sun';
        themeText.textContent = 'Light';
    } else {
        themeIcon.className = 'fas fa-moon';
        themeText.textContent = 'Dark';
    }
}

function toggleTheme() {
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
}

function checkAuth() {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('currentUser');
    
    if (token && user) {
        try {
            authToken = token;
            currentUser = JSON.parse(user);
            document.getElementById('userName').textContent = currentUser.name;
            showDashboard();
        } catch (error) {
            console.error('Invalid stored user data:', error);
            logout();
        }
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
    
    showLoading();
    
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
        hideLoading();
        if (data.token) {
            authToken = data.token;
            currentUser = data.user;
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            document.getElementById('userName').textContent = currentUser.name;
            bootstrap.Modal.getInstance(document.getElementById('loginModal')).hide();
            showDashboard();
            showNotification('Login successful! Welcome back, ' + currentUser.name, 'success');
        } else {
            showNotification(data.message || 'Login failed!', 'error');
        }
    })
    .catch(error => {
        hideLoading();
        console.error('Login error:', error);
        showNotification('Login failed! Please check your credentials.', 'error');
    });
}

function handleRegister(e) {
    e.preventDefault();
    
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const role = document.getElementById('registerRole').value;
    
    showLoading();
    
    fetch('/api/auth/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, email, password, role })
    })
    .then(response => response.json())
    .then(data => {
        hideLoading();
        if (data.user_id) {
            showNotification('Registration successful! Please login.', 'success');
            document.getElementById('register-tab').click();
            document.getElementById('registerForm').reset();
        } else {
            showNotification(data.message || 'Registration failed!', 'error');
        }
    })
    .catch(error => {
        hideLoading();
        console.error('Registration error:', error);
        showNotification('Registration failed! Please try again.', 'error');
    });
}

function logout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    authToken = null;
    currentUser = null;
    showLoginModal();
    showNotification('Logged out successfully!', 'info');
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
        <div class="row mb-4 fade-in-up">
            <div class="col-12">
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        <h1 class="display-4 fw-bold">
                            <i class="fas fa-crown text-warning"></i> Dashboard
                        </h1>
                        <p class="lead text-muted">Welcome back, ${currentUser.name}! Here's your hotel overview.</p>
                    </div>
                    <div class="text-end">
                        <div class="badge bg-success fs-6">
                            <i class="fas fa-circle"></i> System Online
                        </div>
                    </div>
                </div>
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
                <div class="card fade-in-left">
                    <div class="card-header">
                        <h5 class="mb-0"><i class="fas fa-chart-line"></i> Revenue Overview</h5>
                    </div>
                    <div class="card-body">
                        <canvas id="revenueChart" height="100"></canvas>
                    </div>
                </div>
            </div>
            
            <div class="col-lg-4 mb-4">
                <div class="card fade-in-right">
                    <div class="card-header">
                        <h5 class="mb-0"><i class="fas fa-bed"></i> Room Status</h5>
                    </div>
                    <div class="card-body">
                        <canvas id="roomStatusChart" height="200"></canvas>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="row">
            <div class="col-12">
                <div class="card fade-in-up">
                    <div class="card-header">
                        <h5 class="mb-0"><i class="fas fa-calendar-check"></i> Recent Bookings</h5>
                    </div>
                    <div class="card-body">
                        <div id="recentBookings">
                            <div class="text-center">
                                <div class="spinner-border spinner-border-sm" role="status">
                                    <span class="visually-hidden">Loading...</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    loadDashboardData();
}

function loadDashboardData() {
    fetch('/api/dashboard/stats', {
        headers: getAuthHeaders()
    })
    .then(response => response.json())
    .then(stats => {
        displayDashboardStats(stats);
        initializeCharts(stats);
        loadRecentBookings();
    })
    .catch(error => {
        console.error('Dashboard error:', error);
        showNotification('Failed to load dashboard data!', 'error');
    });
}

function displayDashboardStats(stats) {
    const statsHtml = `
        <div class="col-md-3 mb-3">
            <div class="stats-card fade-in-up">
                <div class="stats-number">${stats.total_rooms}</div>
                <div class="stats-label">Total Rooms</div>
                <div class="mt-2">
                    <i class="fas fa-bed fa-2x text-primary"></i>
                </div>
            </div>
        </div>
        <div class="col-md-3 mb-3">
            <div class="stats-card fade-in-up" style="animation-delay: 0.1s">
                <div class="stats-number status-available">${stats.available_rooms}</div>
                <div class="stats-label">Available</div>
                <div class="mt-2">
                    <i class="fas fa-check-circle fa-2x text-success"></i>
                </div>
            </div>
        </div>
        <div class="col-md-3 mb-3">
            <div class="stats-card fade-in-up" style="animation-delay: 0.2s">
                <div class="stats-number status-occupied">${stats.occupied_rooms}</div>
                <div class="stats-label">Occupied</div>
                <div class="mt-2">
                    <i class="fas fa-users fa-2x text-danger"></i>
                </div>
            </div>
        </div>
        <div class="col-md-3 mb-3">
            <div class="stats-card fade-in-up" style="animation-delay: 0.3s">
                <div class="stats-number">${stats.occupancy_rate.toFixed(1)}%</div>
                <div class="stats-label">Occupancy Rate</div>
                <div class="mt-2">
                    <i class="fas fa-chart-pie fa-2x text-warning"></i>
                </div>
            </div>
        </div>
        <div class="col-md-4 mb-3">
            <div class="stats-card fade-in-up" style="animation-delay: 0.4s">
                <div class="stats-number">${stats.total_bookings}</div>
                <div class="stats-label">Total Bookings</div>
                <div class="mt-2">
                    <i class="fas fa-calendar fa-2x text-info"></i>
                </div>
            </div>
        </div>
        <div class="col-md-4 mb-3">
            <div class="stats-card fade-in-up" style="animation-delay: 0.5s">
                <div class="stats-number">${stats.confirmed_bookings}</div>
                <div class="stats-label">Confirmed</div>
                <div class="mt-2">
                    <i class="fas fa-check-square fa-2x text-success"></i>
                </div>
            </div>
        </div>
        <div class="col-md-4 mb-3">
            <div class="stats-card fade-in-up" style="animation-delay: 0.6s">
                <div class="stats-number">${stats.total_guests}</div>
                <div class="stats-label">Total Guests</div>
                <div class="mt-2">
                    <i class="fas fa-user-friends fa-2x text-primary"></i>
                </div>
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

function loadRecentBookings() {
    fetch('/api/bookings', {
        headers: getAuthHeaders()
    })
    .then(response => response.json())
    .then(bookings => {
        const recentBookingsHtml = bookings.slice(0, 5).map(booking => `
            <div class="d-flex justify-content-between align-items-center p-3 border-bottom booking-item">
                <div>
                    <h6 class="mb-1">Booking #${booking._id.substring(0, 8)}</h6>
                    <p class="mb-0 text-muted">
                        <i class="fas fa-bed"></i> Room ${booking.room_id} | 
                        <i class="fas fa-calendar"></i> ${new Date(booking.check_in).toLocaleDateString()}
                    </p>
                </div>
                <div class="text-end">
                    <span class="badge bg-${booking.status === 'confirmed' ? 'success' : 'secondary'}">${booking.status}</span>
                    <div class="text-muted small">$${booking.total_amount}</div>
                </div>
            </div>
        `).join('');
        
        document.getElementById('recentBookings').innerHTML = recentBookingsHtml || '<p class="text-muted text-center">No recent bookings found.</p>';
    })
    .catch(error => {
        console.error('Bookings error:', error);
        document.getElementById('recentBookings').innerHTML = '<p class="text-danger text-center">Failed to load bookings.</p>';
    });
}

function showRooms() {
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="row mb-4 fade-in-up">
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
        
        <div class="row mb-4">
            <div class="col-md-3">
                <div class="form-floating">
                    <select class="form-select" id="roomFilter">
                        <option value="">All Rooms</option>
                        <option value="available">Available</option>
                        <option value="occupied">Occupied</option>
                        <option value="maintenance">Maintenance</option>
                    </select>
                    <label for="roomFilter">Filter by Status</label>
                </div>
            </div>
            <div class="col-md-9">
                <div class="input-group">
                    <span class="input-group-text"><i class="fas fa-search"></i></span>
                    <input type="text" class="form-control" placeholder="Search rooms..." id="roomSearch">
                </div>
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
    .then(response => response.json())
    .then(rooms => {
        const roomsHtml = rooms.map((room, index) => `
            <div class="col-lg-4 col-md-6 mb-4 fade-in-up" style="animation-delay: ${index * 0.1}s">
                <div class="room-card h-100">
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
                            <div class="mb-2">
                                <span><i class="fas fa-star"></i> Amenities</span>
                                <div class="mt-1">
                                    ${room.amenities ? room.amenities.split(',').map(amenity => 
                                        `<span class="badge bg-light text-dark me-1">${amenity}</span>`
                                    ).join('') : 'No amenities'}
                                </div>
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
        showNotification('Failed to load rooms!', 'error');
    });
}

function showBookings() {
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="row mb-4 fade-in-up">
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
    .then(response => response.json())
    .then(bookings => {
        const bookingsHtml = bookings.map((booking, index) => `
            <div class="col-lg-6 mb-4 fade-in-up" style="animation-delay: ${index * 0.1}s">
                <div class="booking-card h-100">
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
        showNotification('Failed to load bookings!', 'error');
    });
}

function showGuests() {
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="row mb-4 fade-in-up">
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
    .then(response => response.json())
    .then(guests => {
        const guestsHtml = guests.map((guest, index) => `
            <div class="col-lg-4 col-md-6 mb-4 fade-in-up" style="animation-delay: ${index * 0.1}s">
                <div class="guest-card h-100">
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
                            <div>
                                <i class="fas fa-id-card text-warning me-2"></i>
                                ${guest.id_proof || 'No ID proof'}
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
        showNotification('Failed to load guests!', 'error');
    });
}

function showAnalytics() {
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="row mb-4 fade-in-up">
            <div class="col-12">
                <h1 class="display-5 fw-bold">
                    <i class="fas fa-chart-line text-warning"></i> Analytics & Reports
                </h1>
                <p class="lead text-muted">Comprehensive analytics and insights for your hotel</p>
            </div>
        </div>
        
        <div class="row">
            <div class="col-lg-8 mb-4">
                <div class="card fade-in-left">
                    <div class="card-header">
                        <h5 class="mb-0"><i class="fas fa-chart-bar"></i> Monthly Revenue</h5>
                    </div>
                    <div class="card-body">
                        <canvas id="monthlyRevenueChart" height="100"></canvas>
                    </div>
                </div>
            </div>
            
            <div class="col-lg-4 mb-4">
                <div class="card fade-in-right">
                    <div class="card-header">
                        <h5 class="mb-0"><i class="fas fa-chart-pie"></i> Room Types</h5>
                    </div>
                    <div class="card-body">
                        <canvas id="roomTypesChart" height="200"></canvas>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="row">
            <div class="col-12">
                <div class="card fade-in-up">
                    <div class="card-header">
                        <h5 class="mb-0"><i class="fas fa-calendar-alt"></i> Occupancy Trends</h5>
                    </div>
                    <div class="card-body">
                        <canvas id="occupancyTrendsChart" height="80"></canvas>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    initializeAnalyticsCharts();
}

function initializeAnalyticsCharts() {
    // Monthly Revenue Chart
    const monthlyRevenueCtx = document.getElementById('monthlyRevenueChart').getContext('2d');
    new Chart(monthlyRevenueCtx, {
        type: 'bar',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
            datasets: [{
                label: 'Revenue',
                data: [45000, 52000, 48000, 61000, 58000, 67000, 72000, 69000, 75000, 71000, 68000, 80000],
                backgroundColor: 'rgba(212, 175, 55, 0.8)',
                borderColor: '#D4AF37',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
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
    
    // Room Types Chart
    const roomTypesCtx = document.getElementById('roomTypesChart').getContext('2d');
    new Chart(roomTypesCtx, {
        type: 'pie',
        data: {
            labels: ['Single', 'Double', 'Suite', 'Deluxe'],
            datasets: [{
                data: [25, 35, 20, 20],
                backgroundColor: ['#1E2A5A', '#D4AF37', '#2E7D32', '#C62828'],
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
    
    // Occupancy Trends Chart
    const occupancyTrendsCtx = document.getElementById('occupancyTrendsChart').getContext('2d');
    new Chart(occupancyTrendsCtx, {
        type: 'line',
        data: {
            labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
            datasets: [{
                label: 'Occupancy Rate',
                data: [75, 82, 78, 85],
                borderColor: '#2E7D32',
                backgroundColor: 'rgba(46, 125, 50, 0.1)',
                borderWidth: 3,
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        callback: function(value) {
                            return value + '%';
                        }
                    }
                }
            }
        }
    });
}

// Utility Functions
function showNotification(message, type = 'info') {
    const alertClass = type === 'error' ? 'danger' : type;
    const icon = type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-triangle' : 'info-circle';
    
    const notification = document.createElement('div');
    notification.className = `alert alert-${alertClass} alert-dismissible fade show position-fixed top-0 end-0 m-3`;
    notification.style.zIndex = '9999';
    notification.innerHTML = `
        <i class="fas fa-${icon} me-2"></i>
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 5000);
}

function showLoading() {
    const loader = document.createElement('div');
    loader.id = 'globalLoader';
    loader.className = 'position-fixed top-0 start-0 w-100 h-100 d-flex justify-content-center align-items-center';
    loader.style.backgroundColor = 'rgba(0,0,0,0.5)';
    loader.style.zIndex = '9998';
    loader.innerHTML = `
        <div class="bg-white p-4 rounded-3 text-center">
            <div class="spinner-border text-primary mb-3" role="status">
                <span class="visually-hidden">Loading...</span>
            </div>
            <p class="mb-0">Processing...</p>
        </div>
    `;
    
    document.body.appendChild(loader);
}

function hideLoading() {
    const loader = document.getElementById('globalLoader');
    if (loader) {
        loader.parentNode.removeChild(loader);
    }
}

function addAnimations() {
    // Add smooth scroll behavior
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
}

// Placeholder functions for modals
function showAddRoomModal() {
    showNotification('Add Room modal coming soon!', 'info');
}

function showAddBookingModal() {
    showNotification('Add Booking modal coming soon!', 'info');
}

function showAddGuestModal() {
    showNotification('Add Guest modal coming soon!', 'info');
}

function editRoom(roomId) {
    showNotification('Edit Room functionality coming soon!', 'info');
}

function deleteRoom(roomId) {
    if (confirm('Are you sure you want to delete this room?')) {
        fetch(`/api/rooms/${roomId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        })
        .then(response => response.json())
        .then(data => {
            showNotification('Room deleted successfully!', 'success');
            showRooms();
        })
        .catch(error => {
            console.error('Delete room error:', error);
            showNotification('Failed to delete room!', 'error');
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
            showNotification('Checkout completed successfully!', 'success');
            showBookings();
        })
        .catch(error => {
            console.error('Checkout error:', error);
            showNotification('Failed to checkout!', 'error');
        });
    }
}

function viewGuestDetails(guestId) {
    showNotification('Guest details view coming soon!', 'info');
}

function editGuest(guestId) {
    showNotification('Edit Guest functionality coming soon!', 'info');
}
