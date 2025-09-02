document.addEventListener('DOMContentLoaded', function() {
  // --- DOM Element Selectors ---
  const menuToggle = document.querySelector('.menu-toggle');
  const navMenu = document.querySelector('nav ul');
  const cartToggles = document.querySelectorAll('.cart-toggle-desktop, .cart-toggle-mobile');
  const cartOverlay = document.querySelector('.cart-overlay');
  const cart = document.querySelector('.cart');
  const cartClose = document.querySelector('.cart-close');
  const alertModal = document.getElementById('custom-alert');
  const alertMessage = document.getElementById('alert-message');
  const alertClose = document.getElementById('alert-close');
  
  // --- State ---
  let cartItems = JSON.parse(localStorage.getItem('cart')) || [];
  let menuData = null;

  // --- Event Listeners ---
  
  // Mobile menu toggle
  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      navMenu.classList.toggle('active');
      menuToggle.classList.toggle('active');
    });
  }

  // Cart functionality
  cartToggles.forEach(toggle => {
    toggle.addEventListener('click', toggleCart);
  });
  
  if (cartClose) cartClose.addEventListener('click', toggleCart);
  if (cartOverlay) cartOverlay.addEventListener('click', toggleCart);

  // Custom alert close
  if (alertClose) alertClose.addEventListener('click', hideAlert);

  // --- Functions ---
  
  // Toggle Cart Visibility
  function toggleCart() {
    cart.classList.toggle('open');
    cartOverlay.classList.toggle('open');
    document.body.classList.toggle('no-scroll');
  }
  
  // Show Custom Alert
  function showAlert(message) {
    alertMessage.textContent = message;
    alertModal.style.display = 'flex';
  }

  // Hide Custom Alert
  function hideAlert() {
    alertModal.style.display = 'none';
  }

  // Load menu data
  async function loadMenuData() {
    if (menuData) return menuData;
    try {
      const response = await fetch('js/menu-data.json');
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const data = await response.json();
      menuData = data;
      return data;
    } catch (error) {
      console.error('Error loading menu data:', error);
      return null;
    }
  }

  // Format price display
  function formatPrice(item) {
    const format = (price) => `GHC ${price.toFixed(2)}`;
    if (item.priceOptions && item.priceOptions.length > 0) {
      return `From ${format(item.priceOptions[0])}`;
    }
    if (item.price === 0 && item.description.includes("soup")) {
        return 'With Main';
    }
    return format(item.price);
  }

  // Render Chef's Special items on main page
  async function renderFeaturedItems() {
    const featuredContainer = document.querySelector('.menu-grid');
    if (!featuredContainer) return;
    
    const data = await loadMenuData();
    if (!data || !data.menu.chef_specials) {
        featuredContainer.innerHTML = '<p>Could not load featured items.</p>';
        return;
    }
    
    featuredContainer.innerHTML = data.menu.chef_specials.map(item => `
      <div class="menu-card">
        <div class="menu-card-image">
          <img src="https://placehold.co/400x300/1a1a1a/f3c13e?text=${encodeURIComponent(item.name)}" alt="${item.name}">
        </div>
        <div class="menu-card-content">
          <h3 class="menu-card-title">${item.name}</h3>
          <p class="menu-card-description">${item.description}</p>
          <div class="menu-card-footer">
            <span class="price">${formatPrice(item)}</span>
            <button class="add-to-cart" data-id="${item.id}" data-category="chef_specials">
                <i class="fas fa-cart-plus"></i> Add
            </button>
          </div>
        </div>
      </div>
    `).join('');
    
    addEventListenersToCartButtons();
  }

  // Render full menu
  async function renderFullMenu() {
    const menuContainer = document.querySelector('.menu-container');
    if (!menuContainer) return;
    
    const data = await loadMenuData();
    if (!data) {
        menuContainer.innerHTML = '<p>Our apologies, the menu could not be loaded at this time.</p>';
        return;
    }

    const categoryOrder = ['chef_specials', 'local_dishes', 'soups', 'regular_dishes', 'meat_protein', 'extras', 'beverages'];
    let menuHTML = '';
    
    categoryOrder.forEach(categoryKey => {
      if (!data.menu[categoryKey]) return;

      const category = data.menu[categoryKey];
      const categoryName = categoryKey.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      
      menuHTML += `
        <div class="category-section" id="${categoryKey}">
          <h2 class="category-title">${categoryName}</h2>
          <div class="category-items">
            ${category.map(item => `
              <div class="menu-item">
                <div class="menu-item-info">
                  <div class="menu-item-name">${item.name}</div>
                  <div class="menu-item-description">${item.description}</div>
                </div>
                <div class="menu-item-footer">
                  <span class="price">${formatPrice(item)}</span>
                  ${(item.price > 0 || (item.priceOptions && item.priceOptions.length > 0)) ? `
                    <button class="add-to-cart" data-id="${item.id}" data-category="${categoryKey}">
                      <i class="fas fa-plus"></i> Add
                    </button>` : `<span class="included">Included</span>`
                  }
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    });
    
    menuContainer.innerHTML = menuHTML;
    addEventListenersToCartButtons();
  }
  
  function addEventListenersToCartButtons() {
    document.querySelectorAll('.add-to-cart').forEach(button => {
      button.addEventListener('click', addToCart);
    });
  }

  // Add item to cart
  async function addToCart(event) {
    const button = event.currentTarget;
    const itemId = button.dataset.id;
    const category = button.dataset.category;
    
    const data = await loadMenuData();
    if (!data) return;
    
    const item = data.menu[category].find(i => i.id === itemId);
    if (!item) return;
    
    let price = item.price;
    let priceLabel = '';
    
    if (item.priceOptions && item.priceOptions.length > 0) {
      price = item.priceOptions[0]; // Default to smallest size
    }
    
    const existingItem = cartItems.find(cartItem => cartItem.id === itemId);
    
    if (existingItem) {
      existingItem.quantity++;
    } else {
      cartItems.push({ ...item, quantity: 1, selectedPrice: price });
    }
    
    saveCart();
    updateCartUI();
    
    // Feedback
    button.innerHTML = 'Added!';
    button.classList.add('added');
    const cartIcon = document.querySelector('.cart-toggle-desktop i, .cart-toggle-mobile i');
    if (cartIcon) {
        cartIcon.classList.add('shake');
    }
    
    setTimeout(() => {
      button.innerHTML = button.classList.contains('menu-card-footer') 
        ? '<i class="fas fa-cart-plus"></i> Add' 
        : '<i class="fas fa-plus"></i> Add';
      button.classList.remove('added');
       if (cartIcon) {
        cartIcon.classList.remove('shake');
    }
    }, 1500);
  }

  // Update cart UI
  function updateCartUI() {
    const cartItemsContainer = document.querySelector('.cart-items');
    const cartCounters = document.querySelectorAll('.cart-count');
    const cartTotalEl = document.querySelector('.cart-total .total');
    
    if (!cartItemsContainer || !cartCounters.length || !cartTotalEl) return;
    
    const totalItems = cartItems.reduce((total, item) => total + item.quantity, 0);
    cartCounters.forEach(counter => {
      counter.textContent = totalItems;
      counter.style.display = totalItems > 0 ? 'flex' : 'none';
    });
    
    if (cartItems.length === 0) {
      cartItemsContainer.innerHTML = '<p class="empty-cart">Your cart is empty.</p>';
    } else {
      cartItemsContainer.innerHTML = cartItems.map(item => `
        <div class="cart-item">
          <div class="cart-item-info">
            <div class="cart-item-name">${item.name}</div>
            <div class="cart-item-price">GHC ${(item.selectedPrice || item.price).toFixed(2)}</div>
            <div class="cart-item-quantity">
              <button class="quantity-btn decrease" data-id="${item.id}">-</button>
              <span class="quantity">${item.quantity}</span>
              <button class="quantity-btn increase" data-id="${item.id}">+</button>
            </div>
          </div>
          <button class="remove-item" data-id="${item.id}">&times;</button>
        </div>
      `).join('');
      
      addCartItemEventListeners();
    }
    
    const total = cartItems.reduce((sum, item) => sum + ((item.selectedPrice || item.price) * item.quantity), 0);
    cartTotalEl.textContent = `GHC ${total.toFixed(2)}`;
  }
  
  function addCartItemEventListeners() {
      document.querySelectorAll('.quantity-btn.decrease').forEach(b => b.addEventListener('click', e => updateQuantity(e.target.dataset.id, -1)));
      document.querySelectorAll('.quantity-btn.increase').forEach(b => b.addEventListener('click', e => updateQuantity(e.target.dataset.id, 1)));
      document.querySelectorAll('.remove-item').forEach(b => b.addEventListener('click', e => removeItem(e.target.dataset.id)));
  }

  function updateQuantity(itemId, change) {
      const itemIndex = cartItems.findIndex(item => item.id === itemId);
      if (itemIndex > -1) {
          cartItems[itemIndex].quantity += change;
          if (cartItems[itemIndex].quantity <= 0) {
              cartItems.splice(itemIndex, 1);
          }
          saveCartAndUpdateUI();
      }
  }

  function removeItem(itemId) {
      cartItems = cartItems.filter(item => item.id !== itemId);
      saveCartAndUpdateUI();
  }

  function saveCart() {
      localStorage.setItem('cart', JSON.stringify(cartItems));
  }

  function saveCartAndUpdateUI() {
      saveCart();
      updateCartUI();
  }

  // Checkout via WhatsApp
  const checkoutButton = document.querySelector('.cart-checkout');
  if (checkoutButton) {
    checkoutButton.addEventListener('click', async function() {
      if (cartItems.length === 0) {
        showAlert('Your cart is empty. Please add items to proceed.');
        return;
      }
      
      const data = await loadMenuData();
      const restaurantPhone = data.restaurant.phone.replace(/[+\s]/g, '');
      
      let message = 'Hello, I would like to place an order:\n\n';
      let total = 0;
      
      cartItems.forEach(item => {
        const itemTotal = (item.selectedPrice || item.price) * item.quantity;
        total += itemTotal;
        message += `${item.quantity}x ${item.name} - GHC ${itemTotal.toFixed(2)}\n`;
      });
      
      message += `\n*Total: GHC ${total.toFixed(2)}*\n\nThank you!`;
      
      const whatsappURL = `https://wa.me/${restaurantPhone}?text=${encodeURIComponent(message)}`;
      
      window.open(whatsappURL, '_blank');
    });
  }

  // --- Page Initialization ---
  function init() {
    updateCartUI();
    if (document.querySelector('.menu-grid')) {
      renderFeaturedItems();
    } 
    if (document.querySelector('.menu-container')) {
      renderFullMenu();
    }
  }
  
  init();
});
