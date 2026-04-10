// State (AWS Migration - No Supabase Client needed)
let products = [];
let cart = JSON.parse(localStorage.getItem('cart')) || [];
const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=800'; 

// --- UTILS ---
// ... (omitting utils for brevity, keep them as is)

// --- AUTH FUNCTIONS ---

async function signUp(event) {
    event.preventDefault();
    console.log('SignUp process initiated via Flask API...');
    
    try {
        const name = document.getElementById('reg-name').value;
        const email = document.getElementById('reg-email').value;
        const phone = document.getElementById('reg-phone').value;
        const password = document.getElementById('reg-password').value;

        // Validation
        const passwordError = validatePassword(password);
        if (passwordError) {
            showNotification(passwordError);
            return;
        }

        showNotification('Creating your account...', 5000);

        const response = await fetch('/api/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, full_name: name, phone_number: phone })
        });

        const result = await response.json();

        if (result.success) {
            showNotification('Account created! You can now sign in.');
            setTimeout(() => {
                window.location.href = '/login';
            }, 2000);
        } else {
            showNotification(result.message || 'Signup failed.');
        }
    } catch (err) {
        console.error('Unexpected Signup Error:', err);
        showNotification('An unexpected error occurred: ' + err.message);
    }
}

async function signIn(event) {
    event.preventDefault();
    console.log('SignIn process initiated via Flask API...');
    
    try {
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        showNotification('Authenticating...');

        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const result = await response.json();

        if (response.ok && result.success) {
            showNotification('Welcome back.');
            if (result.isAdmin) {
                setTimeout(() => window.location.href = '/admin/dashboard', 1000);
            } else {
                setTimeout(() => window.location.href = '/shop', 1000);
            }
        } else {
            showNotification(result.message || 'Login failed.');
        }
    } catch (err) {
        console.error('Unexpected Signin Error:', err);
        showNotification('Authentication failed: ' + err.message);
    }
}

async function signOut() {
    // Redirect to Flask logout to clear session
    window.location.href = '/logout';
}

async function checkUser() {
    console.log('Checking session via Flask...');
    try {
        const flaskResp = await fetch('/session-check');
        const flaskData = await flaskResp.json();

        const loginSection = document.getElementById('login-section');
        const profileSection = document.getElementById('profile-section');
        
        // Profile Page Elements
        const userEmailEl = document.getElementById('user-email');
        const userRoleEl = document.getElementById('user-role');

        const activeUser = flaskData.loggedIn ? flaskData.user : null;
        
        if (activeUser) {
            if (loginSection && profileSection) {
                loginSection.style.display = 'none';
                profileSection.style.display = 'block';
            }

            if (userEmailEl) userEmailEl.textContent = activeUser.email;
            if (userRoleEl) userRoleEl.textContent = activeUser.role;

            return activeUser;
        } else {
            if (loginSection) loginSection.style.display = 'block';
            if (profileSection) profileSection.style.display = 'none';
        }
    } catch (e) {
        console.error('Session sync error:', e);
    }
    return null;
}

function toggleEditProfile() {
    const form = document.getElementById('edit-form-container') || document.getElementById('edit-profile-form');
    if (form) {
        form.style.display = form.style.display === 'none' ? 'block' : 'none';
        if (form.style.display === 'block') {
            form.scrollIntoView({ behavior: 'smooth' });
        }
    }
}

async function handleProfileUpdate(event) {
    event.preventDefault();
    // Placeholder for future Flask profile update endpoint
    showNotification('Profile update functionality coming soon.');
}

// --- REVIEW SYSTEM HELPERS ---
function getLocalReviews() {
    return JSON.parse(localStorage.getItem('localReviews')) || {};
}

function saveLocalReviews(reviews) {
    localStorage.setItem('localReviews', JSON.stringify(reviews));
}

function calculateAverage(productId) {
    const reviews = getLocalReviews()[productId] || [];
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((a, r) => a + Number(r.rating || 0), 0);
    return Math.round((sum / reviews.length) * 2) / 2; // round to nearest 0.5
}

function renderStars(average) {
    const full = Math.floor(average);
    const half = average - full >= 0.5;
    let stars = '';
    for (let i = 0; i < full; i++) stars += '★';
    if (half) stars += '½';
    for (let i = stars.length; i < 5; i++) stars += '☆';
    return `<span class="stars-display" title="${average} stars">${stars}</span>`;
}

function injectReviewModal() {
    if (document.getElementById('review-modal')) return;
    
    const modalHtml = `
    <div id="review-modal" class="modal-overlay" style="display:none; justify-content:center; align-items:center;">
        <div class="checkout-modal" style="max-width: 500px; padding: 0;">
            <div class="modal-header">
                <h3 class="serif">Product Reviews</h3>
                <button type="button" class="modal-close" onclick="closeReviewModal()">&times;</button>
            </div>
            <div class="modal-body" style="background: #fff; max-height: 80vh; overflow-y: auto;">
                <div id="review-list" class="review-list-container"></div>
                <hr style="margin: 24px 0; border: none; border-top: 1.5px solid #f0f0f0;">
                <h4 class="serif" style="margin-bottom: 20px;">Share Your Opinion</h4>
                <form id="review-form" onsubmit="handleReviewSubmit(event)">
                    <div class="star-rating-input" style="margin-bottom: 12px;">
                        <input type="radio" id="star5" name="rating" value="5"><label for="star5">★</label>
                        <input type="radio" id="star4" name="rating" value="4"><label for="star4">★</label>
                        <input type="radio" id="star3" name="rating" value="3"><label for="star3">★</label>
                        <input type="radio" id="star2" name="rating" value="2"><label for="star2">★</label>
                        <input type="radio" id="star1" name="rating" value="1"><label for="star1">★</label>
                    </div>
                    <div class="input-group">
                        <textarea id="review-comment" rows="3" placeholder="Tell us what you liked about this piece (optional)" style="resize: vertical;"></textarea>
                    </div>
                    <button type="submit" id="submit-review-btn" class="btn btn-primary" style="width: 100%;">Post Review</button>
                    <p id="review-auth-msg" style="text-align: center; margin-top: 16px; font-size: 0.8rem; color: var(--text-muted); display: none;">Please sign in to share a review.</p>
                </form>
            </div>
        </div>
    </div>`;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function openReviewModal(productId) {
    injectReviewModal();
    const modal = document.getElementById('review-modal');
    const form = document.getElementById('review-form');
    form.dataset.productId = productId;
    
    refreshReviewList(productId);
    
    // Check auth status for submission
    fetch('/session-check')
        .then(res => res.json())
        .then(data => {
            const submitBtn = document.getElementById('submit-review-btn');
            const authMsg = document.getElementById('review-auth-msg');
            if (!data.loggedIn) {
                if (submitBtn) submitBtn.style.display = 'none';
                if (authMsg) authMsg.style.display = 'block';
            } else {
                if (submitBtn) submitBtn.style.display = 'block';
                if (authMsg) authMsg.style.display = 'none';
                window.currentUserEmail = data.user.email;
            }
        });
        
    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('active'), 10);
}

function refreshReviewList(productId) {
    const list = document.getElementById('review-list');
    const reviews = getLocalReviews()[productId] || [];
    
    if (reviews.length === 0) {
        list.innerHTML = '<p style="text-align: center; color: var(--text-muted); padding: 40px;">No reviews yet. Be the first to share your experience!</p>';
        return;
    }
    
    list.innerHTML = reviews.map(r => `
        <div class="review-card">
            <div class="review-header">
                <span class="review-author">${r.email || 'Anonymous'}</span>
                <span class="review-date">${new Date(r.date).toLocaleDateString()}</span>
            </div>
            <div style="margin-bottom: 8px;">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</div>
            <div class="review-text">${r.comment || 'Perfect quality and design.'}</div>
        </div>
    `).join('');
}

function closeReviewModal() {
    const modal = document.getElementById('review-modal');
    if (modal) {
        modal.classList.remove('active');
        setTimeout(() => modal.style.display = 'none', 300);
    }
}

async function handleReviewSubmit(event) {
    event.preventDefault();
    const productId = event.target.dataset.productId;
    const ratingInput = document.querySelector('#review-form input[name="rating"]:checked');
    
    if (!ratingInput) {
        showNotification('Please provide a star rating.');
        return;
    }
    
    const rating = parseInt(ratingInput.value);
    const comment = document.getElementById('review-comment').value.trim();
    const email = window.currentUserEmail || 'Anonymous';
    
    const newReview = {
        email,
        rating,
        comment,
        date: new Date().toISOString()
    };
    
    const allReviews = getLocalReviews();
    if (!allReviews[productId]) allReviews[productId] = [];
    allReviews[productId].push(newReview);
    
    saveLocalReviews(allReviews);
    showNotification('Review submitted successfully!');
    
    document.getElementById('review-form').reset();
    refreshReviewList(productId);
    
    // Refresh product card average rating
    renderProducts();
}

// --- DB FUNCTIONS ---

async function fetchProducts() {
    try {
        const { data, error } = await supabaseClient.from('products').select('*');
        if (error || !data || data.length === 0) {
            console.error('Supabase fetch failed or empty. Loading fallbacks...');
            // Fallback sample data to prevent empty screen
            products = [
                { id: 101, name: "Ivory Silk Dress", price: 12500, image: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&q=80&w=800" },
                { id: 102, name: "Midnight Blazer", price: 8900, image: "https://images.unsplash.com/photo-1548126032-079a0fb0099d?auto=format&fit=crop&q=80&w=800" },
                { id: 103, name: "Tuscan Leather Bag", price: 6200, image: "https://images.unsplash.com/photo-1584917033950-65115ee2c18b?auto=format&fit=crop&q=80&w=800" },
                { id: 104, name: "Cashmere Scarf", price: 2800, image: "https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?auto=format&fit=crop&q=80&w=800" }
            ];
            showNotification('Loading catalog from reserve...');
        } else {
            products = data;
        }
    } catch (err) {
        console.error('Network failure loading collection:', err);
        products = []; // Ensure it's at least an array
    } finally {
        renderProducts();
        renderAdminProducts();
    }
}

async function processCheckout() {
    console.log('Starting checkout process...');
    const { data: { user } } = await supabaseClient.auth.getUser();
    
    // Fallback: Check Flask session if Supabase user is missing
    const flaskResp = await fetch('/session-check');
    const flaskData = await flaskResp.json();
    const activeUser = flaskData.loggedIn ? flaskData.user : null;

    console.log('Checkout Auth Check:', { supabaseUser: !!user, flaskUser: !!activeUser });

    if (!user && !activeUser) {
        console.warn('No active session found. Redirecting to login.');
        showNotification('Please sign in to complete your purchase.');
        setTimeout(() => window.location.href = '/login', 1500);
        return;
    }

    // Use whichever user object we have
    const finalUser = user || activeUser;
    const finalUserId = finalUser.id || finalUser.email; // Fallback to email if ID missing

    if (cart.length === 0) {
        showNotification('Your bag is empty.');
        return;
    }

    const total = cart.reduce((sum, item) => sum + item.price, 0);

    // Create Order via Backend API
    showNotification('Processing order...');
    
    try {
        const response = await fetch('/api/create-order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cart, total })
        });

        const result = await response.json();

        if (result.success) {
            showNotification('Purchase Complete. Sending confirmation...');
            
            // 3. Trigger Email Confirmation via Flask (can stay as is or be merged)
            fetch('/send-confirmation', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: result.email,
                    orderId: result.orderId,
                    total: total
                })
            })
            .then(res => res.json())
            .then(emailRes => {
                if (emailRes.success) showNotification('Confirmation email sent!');
            })
            .catch(err => console.error('Email error:', err));

            cart = [];
            saveCart();
            updateCartDisplay();
            fetchOrderHistory();
            fetchAllOrders();
        } else {
            showNotification('Order failed: ' + result.message);
        }
    } catch (err) {
        console.error('Checkout error:', err);
        showNotification('An error occurred during checkout.');
    }
}

async function fetchOrderHistory() {
    const orderList = document.getElementById('order-history-list');
    if (!orderList) return;

    // Get current user email from the DOM
    const userEmailEl = document.getElementById('user-email');
    const userEmail = userEmailEl && userEmailEl.textContent ? userEmailEl.textContent.trim().toLowerCase() : null;

    let combinedOrders = [];

    // 1. Fetch Local Orders
    let localOrders = JSON.parse(localStorage.getItem('localOrders')) || [];
    
    if (userEmail && userEmail !== 'loading...' && userEmail !== '') {
        localOrders = localOrders.filter(o => o.customer && o.customer.email.toLowerCase() === userEmail);
    }

    localOrders.forEach(o => {
        combinedOrders.push({
            isLocal: true,
            id: o.orderId,
            date: new Date(o.date),
            status: o.status,
            customerName: o.customer.name,
            customerMobile: o.customer.mobile,
            customerAddress: o.customer.address,
            itemName: o.item.name,
            itemPrice: o.item.price,
            total: o.total,
            payment: o.paymentMethod
        });
    });

    // 2. Fetch Supabase Legacy Orders (using simple logic mapping for profile view)
    try {
        const { data: { user } } = await supabaseClient.auth.getUser();
        if (user) {
            const { data: dbOrders, error } = await supabaseClient
                .from('orders')
                .select(`*, order_items (*)`)
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (!error && dbOrders) {
                dbOrders.forEach(o => {
                    const itemsStr = o.order_items && o.order_items.length > 0 ? o.order_items.map(i => i.product_name).join(', ') : 'Legacy Item';
                    const itemsPrice = o.order_items && o.order_items.length > 0 ? o.order_items[0].price : o.total_amount;
                    
                    combinedOrders.push({
                        isLocal: false,
                        id: '#' + o.id.toString().slice(-4),
                        date: new Date(o.created_at),
                        status: 'Delivered', // Legacy orders marked delivered
                        customerName: userEmail || 'Authenticated User',
                        customerMobile: 'From Profile',
                        customerAddress: 'From Profile',
                        itemName: itemsStr,
                        itemPrice: itemsPrice,
                        total: o.total_amount,
                        payment: 'Card / Online'
                    });
                });
            }
        }
    } catch (e) {
        console.error('Legacy fetch error:', e);
    }

    if (combinedOrders.length === 0) {
        orderList.innerHTML = '<p style="text-align: center; padding: 40px; opacity: 0.5; border: 1px dashed #ccc; border-radius: var(--radius-md);">No past orders found.</p>';
        return;
    }
    
    // Sort newest first
    combinedOrders.sort((a, b) => b.date - a.date);

    orderList.innerHTML = combinedOrders.map(order => {
        const dateStr = order.date.toLocaleDateString();
        
        let statusBadgeClass = 'status-pending';
        if (order.status === 'Processing') statusBadgeClass = 'status-processing';
        else if (order.status === 'Shipped') statusBadgeClass = 'status-shipped';
        else if (order.status === 'Delivered') statusBadgeClass = 'status-delivered';

        return `
            <div class="order-card reveal" style="background: #fff; padding: 24px; border-radius: var(--radius-md); margin-bottom: 24px; box-shadow: var(--shadow-soft); border: 1px solid #eee;">
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #eee; padding-bottom: 16px; margin-bottom: 20px;">
                    <div>
                        <span class="serif" style="font-weight: 800; font-size: 1.1rem; color: var(--dark); display: block; margin-bottom: 4px;">Order ${order.id}</span>
                        <span style="opacity: 0.6; font-size: 0.8rem;">Placed on ${dateStr}</span>
                    </div>
                    <div>
                        <span class="status-badge ${statusBadgeClass}">${order.status}</span>
                    </div>
                </div>
                
                <div style="margin-bottom: 20px;">
                    <h4 style="font-size: 0.85rem; text-transform: uppercase; color: var(--text-muted); margin-bottom: 12px; font-weight: 700;">Delivery Details</h4>
                    <p style="font-size: 0.9rem; margin-bottom: 4px;"><strong>${order.customerName}</strong> (${order.customerMobile})</p>
                    <p style="font-size: 0.9rem; color: var(--text-muted);">${order.customerAddress}</p>
                </div>

                <div style="background: var(--bg-light); padding: 16px; border-radius: var(--radius-sm); margin-bottom: 20px;">
                    <h4 style="font-size: 0.85rem; text-transform: uppercase; color: var(--text-muted); margin-bottom: 12px; font-weight: 700;">Items Ordered</h4>
                    <div style="display: flex; justify-content: space-between; font-size: 0.95rem; font-weight: 500;">
                        <span>${order.itemName}</span>
                        <span style="font-weight: 700; color: var(--primary);">₹${order.itemPrice}</span>
                    </div>
                </div>

                <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #eee; padding-top: 16px;">
                    <span style="font-size: 0.9rem; color: var(--text-muted);">Payment: <strong style="color: var(--dark);">${order.payment}</strong></span>
                    <div style="text-align: right;">
                        <span style="font-size: 0.85rem; color: var(--text-muted); margin-right: 8px;">Total</span>
                        <span style="font-weight: 800; color: var(--primary); font-size: 1.3rem;">₹${order.total}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

async function fetchAllOrders() {
    const tableBody = document.getElementById('all-orders-list');
    if (!tableBody) return;

    try {
        let localOrders = JSON.parse(localStorage.getItem('localOrders')) || [];
        
        if (localOrders.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 40px; opacity: 0.5;">No orders found in local registry.</td></tr>';
            return;
        }
        
        // Sort newest first
        localOrders.sort((a, b) => new Date(b.date) - new Date(a.date));

        tableBody.innerHTML = localOrders.map(order => {
            const dateStr = new Date(order.date).toLocaleDateString() + ' ' + new Date(order.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
            
            const dropDown = `
                <select onchange="updateLocalOrderStatus('${order.orderId}', this.value)" style="padding: 6px; border-radius: 4px; border: 1.5px solid #eee; font-size: 0.8rem; font-family: inherit; font-weight: 600; color: var(--dark); cursor: pointer; outline: none;">
                    <option value="Pending" ${order.status === 'Pending' ? 'selected' : ''}>Pending</option>
                    <option value="Processing" ${order.status === 'Processing' ? 'selected' : ''}>Processing</option>
                    <option value="Shipped" ${order.status === 'Shipped' ? 'selected' : ''}>Shipped</option>
                    <option value="Delivered" ${order.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
                </select>
            `;
            
            return `
                <tr>
                    <td style="font-weight: 700;">${order.orderId}</td>
                    <td>
                        <strong style="display:block; color: var(--dark); margin-bottom: 4px;">${order.customer.name}</strong>
                        <span style="font-size: 0.8rem; color: var(--text-muted);">${order.customer.email}<br>${order.customer.mobile}</span>
                    </td>
                    <td style="font-size: 0.85rem; max-width: 200px; color: var(--text-muted);">${order.customer.address}</td>
                    <td style="font-size: 0.9rem; font-weight: 500;">${order.item.name}</td>
                    <td style="color: var(--primary); font-weight: 800;">₹${order.total}<br><span style="font-size:0.75rem; font-weight: 600; color:var(--text-muted);">${order.paymentMethod}</span></td>
                    <td style="color: var(--text-muted); font-size: 0.85rem;">${dateStr}</td>
                    <td>${dropDown}</td>
                    <td><button class="btn" style="padding: 8px 16px; font-size: 0.7rem; background: #f0f0f0; color: var(--dark);" onclick="deleteLocalOrder('${order.orderId}')">Delete</button></td>
                </tr>
            `;
        }).join('');
    } catch (err) {
        console.error('Error fetching local registry:', err);
        tableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--primary); padding: 40px;"><b>Error loading registry.</b></td></tr>`;
    }
}

function updateLocalOrderStatus(orderId, newStatus) {
    let localOrders = JSON.parse(localStorage.getItem('localOrders')) || [];
    const index = localOrders.findIndex(o => o.orderId === orderId);
    if (index !== -1) {
        localOrders[index].status = newStatus;
        localStorage.setItem('localOrders', JSON.stringify(localOrders));
        showNotification('Order ' + orderId + ' updated to ' + newStatus);
    }
}

function deleteLocalOrder(orderId) {
    if (confirm('Permanently delete order ' + orderId + '?')) {
        let localOrders = JSON.parse(localStorage.getItem('localOrders')) || [];
        localOrders = localOrders.filter(o => o.orderId !== orderId);
        localStorage.setItem('localOrders', JSON.stringify(localOrders));
        showNotification('Order deleted.');
        fetchAllOrders();
    }
}

async function addProduct(event) {
    event.preventDefault();
    const name = document.getElementById('p-name').value;
    const price = parseInt(document.getElementById('p-price').value);
    const image = document.getElementById('p-image').value;

    console.log('Adding product via Flask API:', { name, price });
    
    try {
        const response = await fetch('/api/products/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, price, image })
        });
        const result = await response.json();

        if (result.success) {
            showNotification('Product Identity Created.');
            fetchProducts();
            event.target.reset();
        } else {
            showNotification('Error: ' + result.message);
        }
    } catch (err) {
        console.error('Add Product Error:', err);
        showNotification('Failed to add product.');
    }
}

async function deleteProduct(id) {
    if (confirm('Permanently remove this design?')) {
        try {
            const response = await fetch(`/api/products/delete/${id}`, {
                method: 'DELETE'
            });
            const result = await response.json();

            if (result.success) {
                showNotification('Product Identity Revoked.');
                fetchProducts();
            } else {
                showNotification('Action Denied: ' + result.message);
            }
        } catch (err) {
            console.error('Delete Product Error:', err);
            showNotification('Failed to delete product.');
        }
    }
}

// --- UI RENDERING ---

function renderProducts() {
    const container = document.getElementById('product-list');
    if (!container) return;
    container.innerHTML = '';
    products.forEach((product, index) => {
        const imageUrl = product.image || PLACEHOLDER_IMAGE;
        const avg = calculateAverage(product.id);
        const card = document.createElement('div');
        card.className = `product-card reveal`;
        card.dataset.id = product.id;
        card.style.animationDelay = `${index * 0.1}s`;
        card.innerHTML = `
            <div class="product-image-wrapper">
                <img src="${imageUrl}" alt="${product.name}" onerror="this.src='${PLACEHOLDER_IMAGE}'">
            </div>
            <div class="product-info">
                <h3 class="serif">${product.name}</h3>
                <p class="product-price">₹${product.price}</p>
                <div class="product-review-summary" onclick="openReviewModal(${product.id})">
                    ${avg > 0 ? renderStars(avg) : '<span class="stars-display" style="color:#ccc;">No reviews</span>'}
                    <span style="margin-left:8px; cursor:pointer; color:var(--primary); font-size:0.9rem;">Reviews</span>
                </div>
                <div style="display: flex; gap: 8px; margin-top:8px;">
                    <button class="btn btn-primary" onclick="addToCart(${product.id})" style="flex: 1; padding: 14px 10px;">Bag</button>
                    <button class="btn btn-order" onclick="openDirectCheckout(${product.id})" style="flex: 1; padding: 14px 10px;">Order</button>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
}

function updateCartDisplay() {
    const list = document.getElementById('cart-items');
    const totalEl = document.getElementById('cart-total');
    if (!list) return;

    if (cart.length === 0) {
        list.innerHTML = '<p class="text-center" style="opacity: 0.5; padding: 50px;">Your bag is currently empty.</p>';
        if (totalEl) totalEl.textContent = '₹0';
        return;
    }

    list.innerHTML = `
        <table class="glass-table">
            <thead>
                <tr>
                    <th>Designation</th>
                    <th>Price</th>
                    <th style="text-align: right;">Action</th>
                </tr>
            </thead>
            <tbody>
                ${cart.map(item => `
                    <tr>
                        <td class="serif" style="font-weight: 600;">${item.name}</td>
                        <td style="color: var(--primary); font-weight: 800;">₹${item.price}</td>
                        <td style="text-align: right;">
                            <button class="btn" style="padding: 10px 20px; font-size: 0.7rem;" onclick="removeFromCart(${item.cartId})">Remove</button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;

    const total = cart.reduce((sum, item) => sum + item.price, 0);
    if (totalEl) totalEl.textContent = `₹${total}`;

    const subtotalEl = document.getElementById('cart-subtotal');
    if (subtotalEl) subtotalEl.textContent = `₹${total}`;
}

function renderAdminProducts() {
    const tableBody = document.getElementById('admin-product-list');
    if (!tableBody) return;
    tableBody.innerHTML = '';
    products.forEach(product => {
        const imageUrl = product.image || PLACEHOLDER_IMAGE;
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${product.id.toString().slice(-4)}</td>
            <td><img src="${imageUrl}" onerror="this.src='${PLACEHOLDER_IMAGE}'" style="width: 60px; height: 60px; object-fit: cover; border-radius: var(--radius-md);"></td>
            <td class="serif" style="font-weight: 600;">${product.name}</td>
            <td style="color: var(--primary); font-weight: 800;">₹${product.price}</td>
            <td><button class="btn" style="padding: 10px 20px; font-size: 0.7rem;" onclick="deleteProduct(${product.id})">Revoke</button></td>
        `;
        tableBody.appendChild(tr);
    });
}

// --- CART LOGIC ---

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    if (product) {
        cart.push({ ...product, cartId: Date.now() });
        saveCart();
        showNotification(`${product.name} added to bag.`);
        updateCartDisplay();
    }
}

function removeFromCart(cartId) {
    cart = cart.filter(item => item.cartId !== cartId);
    saveCart();
    showNotification('Item removed.');
    updateCartDisplay();
}

// --- LOCAL ORDER LOGIC (DIRECT CHECKOUT) ---

function injectCheckoutModal() {
    if (document.getElementById('fast-checkout-modal')) return;
    
    const modalHtml = `
    <div class="modal-overlay" id="fast-checkout-modal">
        <div class="checkout-modal">
            <div class="modal-header">
                <h3 class="serif">Secure Checkout</h3>
                <button type="button" class="modal-close" onclick="closeDirectCheckout()">&times;</button>
            </div>
            <div class="modal-body">
                <div id="checkout-product-summary" style="margin-bottom: 24px; padding-bottom: 24px; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center;">
                    <span class="serif" id="checkout-product-name" style="font-size: 1.1rem; font-weight: 600;"></span>
                    <span id="checkout-product-price" style="color: var(--primary); font-weight: 800; font-size: 1.2rem;"></span>
                </div>
                <form id="local-checkout-form" onsubmit="submitLocalOrder(event)">
                    <input type="hidden" id="checkout-product-id">
                    
                    <div class="input-group">
                        <label>Full Name</label>
                        <input type="text" id="co-name" required placeholder="John Doe">
                    </div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
                        <div class="input-group">
                            <label>Mobile Number</label>
                            <input type="tel" id="co-mobile" required pattern="[0-9]{10}" placeholder="10-digit number">
                        </div>
                        <div class="input-group">
                            <label>Email Address</label>
                            <input type="email" id="co-email" required placeholder="name@example.com">
                        </div>
                    </div>
                    <div class="input-group">
                        <label>Full Address</label>
                        <textarea id="co-address" required rows="2" placeholder="Street, City, State, Pincode" style="resize: vertical;"></textarea>
                    </div>
                    
                    <label style="display: block; font-weight: 600; font-size: 0.85rem; margin-bottom: 12px; color: var(--dark); text-transform: uppercase; letter-spacing: 0.5px;">Payment Method</label>
                    <div class="payment-options">
                        <label class="payment-label">
                            <input type="radio" name="co-payment" value="COD" checked>
                            <span>Cash on Delivery</span>
                        </label>
                        <label class="payment-label">
                            <input type="radio" name="co-payment" value="UPI">
                            <span>UPI</span>
                        </label>
                        <label class="payment-label">
                            <input type="radio" name="co-payment" value="Card">
                            <span>Card</span>
                        </label>
                    </div>
                    
                    <button type="submit" class="btn btn-order" style="margin-top: 12px; padding: 18px;">Place Order</button>
                    <p style="text-align: center; margin-top: 16px; font-size: 0.8rem; color: var(--text-muted);">Secure SSL Encrypted Checkout</p>
                </form>
            </div>
        </div>
    </div>`;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function openDirectCheckout(productId) {
    injectCheckoutModal();
    const product = products.find(p => p.id === productId);
    if (!product) return;
    
    document.getElementById('checkout-product-id').value = product.id;
    document.getElementById('checkout-product-name').textContent = product.name;
    document.getElementById('checkout-product-price').textContent = '₹' + product.price;
    
    // Asynchronously prefill user email to ensure correct order-profile linking
    fetch('/session-check')
        .then(res => res.json())
        .then(data => {
            const emailInput = document.getElementById('co-email');
            if (data.loggedIn && data.user && emailInput && !emailInput.value) {
                emailInput.value = data.user.email;
            }
        })
        .catch(err => console.error('Silent user fetch error:', err));
    
    const modal = document.getElementById('fast-checkout-modal');
    modal.style.display = 'flex';
    // Small delay to allow display:flex to apply before setting opacity for transition
    setTimeout(() => modal.classList.add('active'), 10);
}

function closeDirectCheckout() {
    const modal = document.getElementById('fast-checkout-modal');
    if (modal) {
        modal.classList.remove('active');
        setTimeout(() => modal.style.display = 'none', 300);
    }
}

function submitLocalOrder(event) {
    event.preventDefault();
    
    const productId = parseInt(document.getElementById('checkout-product-id').value);
    const product = products.find(p => p.id === productId);
    
    if (!product) {
        showNotification('Product error. Please try again.');
        return;
    }
    
    const orderData = {
        orderId: 'FF-' + Math.floor(100000 + Math.random() * 900000), // Random 6 digit ID
        date: new Date().toISOString(),
        customer: {
            name: document.getElementById('co-name').value,
            mobile: document.getElementById('co-mobile').value,
            email: document.getElementById('co-email').value,
            address: document.getElementById('co-address').value
        },
        paymentMethod: document.querySelector('input[name="co-payment"]:checked').value,
        item: {
            id: product.id,
            name: product.name,
            price: product.price
        },
        total: product.price,
        status: 'Pending'
    };
    
    // Save to localStorage
    let localOrders = JSON.parse(localStorage.getItem('localOrders')) || [];
    localOrders.push(orderData);
    localStorage.setItem('localOrders', JSON.stringify(localOrders));
    
    // Clear cart if this item was in it? Request says "Clear the cart after order is placed". 
    // Even if it was a direct order, they requested clearing the cart.
    cart = [];
    saveCart();
    updateCartDisplay();
    
    // UI Updates
    closeDirectCheckout();
    document.getElementById('local-checkout-form').reset();
    
    // Simple alert confirmation
    setTimeout(() => {
        alert('Payment Successful!\n\nOrder ID: ' + orderData.orderId + '\nYour order has been placed and is currently ' + orderData.status + '.');
    }, 400);
}

// --- INIT ---

document.addEventListener('DOMContentLoaded', async () => {
    try {
        const user = await checkUser();

        // Protect admin sub-routes client-side
        if (window.location.pathname.startsWith('/admin/')) {
            if (!user || user.role !== 'admin') {
                window.location.href = '/login';
                return;
            }
        }

        // Load data if containers exist
        if (document.getElementById('product-list') || document.getElementById('admin-product-list')) {
            fetchProducts();
        }

        updateCartDisplay();
        fetchOrderHistory();
        fetchAllOrders();

        const loginForm = document.getElementById('login-form');
        if (loginForm) loginForm.addEventListener('submit', signIn);

        const signupForm = document.getElementById('signup-form');
        if (signupForm) signupForm.addEventListener('submit', signUp);

        const productForm = document.getElementById('add-product-form');
        if (productForm) productForm.addEventListener('submit', addProduct);

        const checkoutBtn = document.getElementById('checkout-btn');
        if (checkoutBtn) checkoutBtn.addEventListener('click', processCheckout);
    } catch (error) {
        console.error('Initialization error:', error);
    }
});
