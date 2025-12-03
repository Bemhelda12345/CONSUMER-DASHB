import { auth } from "./firebase-config.js";
import { loginUser, registerUser, logoutUser } from "./auth.js";
import { renderProfilePage } from "./profile.js";
import { renderConsumptionDashboard, cleanupConsumptionListener } from "./consumption-fixed.js";
import { renderPaymentSection, initializePaymentSystem } from "./payment.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";

// Application state
let currentUser = null;
let currentPage = null;

// Initialize the application
function initializeApp() {
  console.log("Initializing ElectriTrack application...");
  
  // Set up authentication state observer
  onAuthStateChanged(auth, (user) => {
    currentUser = user;
    updateNavigation(user);
    handleAuthStateChange(user);
  });

  // Set up navigation event listeners
  setupNavigation();
  
  // Set up hash change listener for routing
  window.addEventListener("hashchange", handleRouteChange);
  
  // Handle initial route
  handleRouteChange();
}

// Handle authentication state changes
function handleAuthStateChange(user) {
  if (user) {
    console.log("User authenticated:", user.email, "UID:", user.uid);
    console.log("Current hash:", window.location.hash);
    
    // If user is authenticated and on auth page, redirect to dashboard
    if (window.location.hash === "#auth" || window.location.hash === "" || window.location.hash === "#") {
      console.log("Redirecting authenticated user to dashboard");
      window.location.hash = "#dashboard";
    }
  } else {
    console.log("User not authenticated");
    console.log("Current hash:", window.location.hash);
    
    // If user is not authenticated and not on auth page, redirect to auth
    if (window.location.hash !== "#auth") {
      console.log("Redirecting unauthenticated user to auth page");
      window.location.hash = "#auth";
    }
  }
}

// Update navigation based on authentication state
function updateNavigation(user) {
  const navAuth = document.getElementById("nav-auth");
  const navProfile = document.getElementById("nav-profile");
  const navDashboard = document.getElementById("nav-dashboard");
  const navTrends = document.getElementById("nav-trends");
  const navPay = document.getElementById("nav-pay");

  const sidebarAuth = document.getElementById("sidebar-auth");
  const sidebarProfile = document.getElementById("sidebar-profile");
  const sidebarDashboard = document.getElementById("sidebar-dashboard");
  const sidebarTrends = document.getElementById("sidebar-trends");
  const sidebarPay = document.getElementById("sidebar-pay");

  if (user) {
    // User is authenticated
    if (navAuth) {
      navAuth.textContent = "Logout";
      navAuth.href = "#logout";
    }
    if (sidebarAuth) {
      sidebarAuth.textContent = "Logout";
      sidebarAuth.href = "#logout";
    }
    if (navProfile) navProfile.style.display = "inline";
    if (sidebarProfile) sidebarProfile.style.display = "block";
    if (navDashboard) navDashboard.style.display = "inline";
    if (sidebarDashboard) sidebarDashboard.style.display = "block";
    if (navPay) navPay.style.display = "none";
    if (sidebarPay) sidebarPay.style.display = "none";

    // Update brand to show user name
    const navBrand = document.querySelector(".nav-brand h1");
    const userName = user.displayName || user.email.split('@')[0];
    navBrand.innerHTML = `⚡ ElectriTrack <span class="user-greeting">- Hello, ${userName}</span>`;
  } else {
    // User is not authenticated
    if (navAuth) {
      navAuth.textContent = "Sign In";
      navAuth.href = "#auth";
    }
    if (sidebarAuth) {
      sidebarAuth.textContent = "Sign In";
      sidebarAuth.href = "#auth";
    }
    if (navProfile) navProfile.style.display = "none";
    if (sidebarProfile) sidebarProfile.style.display = "none";
    if (navDashboard) navDashboard.style.display = "none";
    if (sidebarDashboard) sidebarDashboard.style.display = "none";
    if (navPay) navPay.style.display = "none";
    if (sidebarPay) sidebarPay.style.display = "none";

    // Reset brand
    document.querySelector(".nav-brand h1").innerHTML = "⚡ ElectriTrack";
  }
}

// Set up navigation event listeners
function setupNavigation() {
  // Hamburger menu toggle
  const hamburger = document.getElementById("hamburger");
  const sidebar = document.getElementById("sidebar");
  if (hamburger && sidebar) {
    hamburger.addEventListener("click", () => {
      sidebar.classList.toggle("active");
    });
  }

  // Dashboard navigation
  const navDashboard = document.getElementById("nav-dashboard");
  const sidebarDashboard = document.getElementById("sidebar-dashboard");
  if (navDashboard) {
    navDashboard.addEventListener("click", (e) => {
      e.preventDefault();
      if (currentUser) {
        window.location.hash = "#dashboard";
      } else {
        window.location.hash = "#auth";
      }
      closeSidebar();
    });
  }
  if (sidebarDashboard) {
    sidebarDashboard.addEventListener("click", (e) => {
      e.preventDefault();
      if (currentUser) {
        window.location.hash = "#dashboard";
      } else {
        window.location.hash = "#auth";
      }
      closeSidebar();
    });
  }

  // Profile navigation
  const navProfile = document.getElementById("nav-profile");
  const sidebarProfile = document.getElementById("sidebar-profile");
  if (navProfile) {
    navProfile.addEventListener("click", (e) => {
      e.preventDefault();
      if (currentUser) {
        window.location.hash = "#profile";
      } else {
        window.location.hash = "#auth";
      }
      closeSidebar();
    });
  }
  if (sidebarProfile) {
    sidebarProfile.addEventListener("click", (e) => {
      e.preventDefault();
      if (currentUser) {
        window.location.hash = "#profile";
      } else {
        window.location.hash = "#auth";
      }
      closeSidebar();
    });
  }

  // Pay navigation
  const navPay = document.getElementById("nav-pay");
  const sidebarPay = document.getElementById("sidebar-pay");
  if (navPay) {
    navPay.addEventListener("click", (e) => {
      e.preventDefault();
      if (currentUser) {
        window.location.hash = "#pay";
      } else {
        window.location.hash = "#auth";
      }
      closeSidebar();
    });
  }
  if (sidebarPay) {
    sidebarPay.addEventListener("click", (e) => {
      e.preventDefault();
      if (currentUser) {
        window.location.hash = "#pay";
      } else {
        window.location.hash = "#auth";
      }
      closeSidebar();
    });
  }

  // Auth/Logout navigation
  const navAuth = document.getElementById("nav-auth");
  const sidebarAuth = document.getElementById("sidebar-auth");
  if (navAuth) {
    navAuth.addEventListener("click", async (e) => {
      e.preventDefault();
      if (currentUser) {
        // Logout
        try {
          await logoutUser();
          window.location.hash = "#auth";
        } catch (error) {
          console.error("Logout failed:", error);
          alert("Failed to logout. Please try again.");
        }
      } else {
        // Go to auth page
        window.location.hash = "#auth";
      }
      closeSidebar();
    });
  }
  if (sidebarAuth) {
    sidebarAuth.addEventListener("click", async (e) => {
      e.preventDefault();
      if (currentUser) {
        // Logout
        try {
          await logoutUser();
          window.location.hash = "#auth";
        } catch (error) {
          console.error("Logout failed:", error);
          alert("Failed to logout. Please try again.");
        }
      } else {
        // Go to auth page
        window.location.hash = "#auth";
      }
      closeSidebar();
    });
  }
}

// Function to close sidebar
function closeSidebar() {
  const sidebar = document.getElementById("sidebar");
  if (sidebar) {
    sidebar.classList.remove("active");
  }
}

// Handle route changes
function handleRouteChange() {
  const hash = window.location.hash || "#dashboard";
  console.log("Route change to:", hash, "Current user:", currentUser ? currentUser.email : "none");
  
  // Clean up previous page resources
  cleanupCurrentPage();
  
  // Route to appropriate page
  switch (hash) {
    case "#dashboard":
      if (currentUser) {
        console.log("Rendering dashboard for authenticated user");
        renderDashboardPage();
      } else {
        console.log("User not authenticated, redirecting to auth");
        window.location.hash = "#auth";
        return; // Prevent further execution
      }
      break;
    case "#profile":
      if (currentUser) {
        console.log("Rendering profile for authenticated user");
        renderProfilePageWrapper();
      } else {
        console.log("User not authenticated, redirecting to auth");
        window.location.hash = "#auth";
        return; // Prevent further execution
      }
      break;
    case "#pay":
      if (currentUser) {
        console.log("Rendering pay page for authenticated user");
        renderPayPage();
      } else {
        console.log("User not authenticated, redirecting to auth");
        window.location.hash = "#auth";
        return; // Prevent further execution
      }
      break;
    case "#auth":
      console.log("Rendering auth page");
      renderAuthPage();
      break;
    case "#logout":
      // This is handled by navigation click event
      console.log("Logout route - should be handled by navigation");
      break;
    default:
      console.log("Unknown route, redirecting based on auth state");
      // Default to dashboard or auth based on authentication state
      if (currentUser) {
        window.location.hash = "#dashboard";
      } else {
        window.location.hash = "#auth";
      }
      return; // Prevent further execution
  }
  
  // Update active navigation
  updateActiveNavigation(hash);
}

// Update active navigation styling
function updateActiveNavigation(hash) {
  // Remove active class from all nav links
  document.querySelectorAll(".nav-link").forEach(link => {
    link.classList.remove("active");
  });
  document.querySelectorAll(".sidebar-link").forEach(link => {
    link.classList.remove("active");
  });

  // Add active class to current page
  switch (hash) {
    case "#dashboard":
      const navDash = document.getElementById("nav-dashboard");
      const sidebarDash = document.getElementById("sidebar-dashboard");
      if (navDash) navDash.classList.add("active");
      if (sidebarDash) sidebarDash.classList.add("active");
      break;
    case "#profile":
      const navProf = document.getElementById("nav-profile");
      const sidebarProf = document.getElementById("sidebar-profile");
      if (navProf) navProf.classList.add("active");
      if (sidebarProf) sidebarProf.classList.add("active");
      break;
    case "#pay":
      const navPay = document.getElementById("nav-pay");
      const sidebarPay = document.getElementById("sidebar-pay");
      if (navPay) navPay.classList.add("active");
      if (sidebarPay) sidebarPay.classList.add("active");
      break;
    case "#auth":
      const navAuth = document.getElementById("nav-auth");
      const sidebarAuth = document.getElementById("sidebar-auth");
      if (navAuth) navAuth.classList.add("active");
      if (sidebarAuth) sidebarAuth.classList.add("active");
      break;
  }
}

// Render dashboard page
function renderDashboardPage() {
  currentPage = "dashboard";
  renderConsumptionDashboard();
}

// Render profile page wrapper
function renderProfilePageWrapper() {
  currentPage = "profile";
  renderProfilePage();
}

// Render trends page wrapper
function renderTrendsPageWrapper() {
  currentPage = "trends";
  console.log("Starting to import trends.js...");
  // Import the trends view module and render it
  import("./trends.js").then(module => {
    console.log("Trends module imported successfully, renderTrendsView exists:", typeof module.renderTrendsView);
    if (typeof module.renderTrendsView === 'function') {
      module.renderTrendsView().catch(err => {
        console.error("Error in renderTrendsView:", err);
        console.error("renderTrendsView error details:", err.message, err.stack);
      });
    } else {
      console.error("renderTrendsView is not a function. Available exports:", Object.keys(module));
    }
  }).catch(error => {
    console.error("Error loading trends module:", error);
    console.error("Error details:", error.message);
    console.error("Error stack:", error.stack);
    window.location.hash = "#dashboard";
  });
}

// Render pay page
function renderPayPage() {
  currentPage = "pay";
  const container = document.getElementById("app-container");
  
  // Render the payment section with bill payment form
  container.innerHTML = renderPaymentSection();
  
  // Initialize the payment system functionality
  initializePaymentSystem();
}

// Setup payment page functionality
function setupPaymentPage() {
  // Auto-pay toggle
  const autoPayToggle = document.getElementById('auto-pay-toggle');
  if (autoPayToggle) {
    autoPayToggle.addEventListener('change', function() {
      if (this.checked) {
        alert('Auto-pay has been enabled. You will be notified before each automatic payment.');
      } else {
        alert('Auto-pay has been disabled.');
      }
    });
  }
}

// Handle pay now button
function handlePayNow() {
  if (confirm('Proceed to pay $127.45 using your default payment method (Visa •••• 4242)?')) {
    // Simulate payment processing
    const payButton = document.querySelector('.btn-pay-now');
    const originalText = payButton.textContent;
    payButton.textContent = 'Processing...';
    payButton.disabled = true;
    
    setTimeout(() => {
      alert('Payment successful! Your bill has been paid.');
      // Update UI to show paid status
      const billStatus = document.querySelector('.bill-status');
      if (billStatus) {
        billStatus.textContent = 'Paid';
        billStatus.className = 'bill-status paid';
      }
      payButton.textContent = 'Paid';
      payButton.disabled = true;
      payButton.style.backgroundColor = '#10b981';
    }, 2000);
  }
}

// Handle add payment method
function handleAddPaymentMethod() {
  alert('Add Payment Method feature will be implemented soon. You will be able to add credit cards, debit cards, and bank accounts.');
}

// Render authentication page
function renderAuthPage() {
  currentPage = "auth";
  const container = document.getElementById("app-container");
  container.innerHTML = `
    <div class="auth-container">
      <div class="auth-card">
        <div class="auth-header">
          <h2>Welcome to ElectriTrack</h2>
          <p>Monitor your electricity consumption and manage payments</p>
        </div>
        
        <div class="auth-tabs">
          <button class="auth-tab active" id="signin-tab">Sign In</button>
          <button class="auth-tab" id="signup-tab">Sign Up</button>
        </div>
        
        <!-- Sign In Form -->
        <form id="signin-form" class="auth-form">
          <div class="form-group">
            <label for="signin-email">Email Address</label>
            <input type="email" id="signin-email" placeholder="Enter your email" required />
          </div>
          
          <div class="form-group">
            <label for="signin-password">Password</label>
            <div style="position: relative;">
              <input type="password" id="signin-password" placeholder="Enter your password" required style="width: 100%; padding-right: 45px;" />
              <button type="button" id="toggle-signin-password" style="position: absolute; right: 10px; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; color: #3b82f6; font-size: 0.85rem; padding: 5px;">Show</button>
            </div>
          </div>
          
          <div style="text-align: right; margin-bottom: 1rem;">
            <a href="#" id="forgot-password-link" style="color: #3b82f6; text-decoration: none; font-size: 0.9rem; font-weight: 500;">Forgot Password?</a>
          </div>
          
          <div id="signin-error" class="error-message"></div>
          
          <button type="submit" class="btn-primary">
            <span class="btn-text">Sign In</span>
            <div class="btn-loading" style="display: none;">Signing in...</div>
          </button>
        </form>
        
        <!-- Forgot Password Form -->
        <form id="forgot-password-form" class="auth-form" style="display: none;">
          <div class="form-group">
            <label for="forgot-email">Email Address</label>
            <input type="email" id="forgot-email" placeholder="Enter your email" required />
          </div>
          
          <div id="forgot-error" class="error-message"></div>
          <div id="forgot-success" class="success-message" style="display: none;"></div>
          
          <button type="submit" class="btn-primary">
            <span class="btn-text">Send Reset Link</span>
            <div class="btn-loading" style="display: none;">Sending...</div>
          </button>
          
          <div style="text-align: center; margin-top: 1rem;">
            <a href="#" id="back-to-signin-link" style="color: #3b82f6; text-decoration: none; font-size: 0.9rem; font-weight: 500;">← Back to Sign In</a>
          </div>
        </form>
        
        <!-- Sign Up Form -->
        <form id="signup-form" class="auth-form" style="display: none;">
          <div class="form-group">
            <label for="signup-name">Full Name</label>
            <input type="text" id="signup-name" placeholder="Enter your full name" required />
          </div>
          
          <div class="form-group">
            <label for="signup-email">Email Address</label>
            <input type="email" id="signup-email" placeholder="Enter your email" required />
          </div>
          
          <div class="form-group">
            <label for="signup-password">Password</label>
            <input type="password" id="signup-password" placeholder="Create a password (min 6 characters)" required minlength="6" />
          </div>
          
          <div class="form-group">
            <label for="signup-confirm">Confirm Password</label>
            <input type="password" id="signup-confirm" placeholder="Confirm your password" required />
          </div>
          
          <div id="signup-error" class="error-message"></div>
          
          <button type="submit" class="btn-primary">
            <span class="btn-text">Sign Up</span>
            <div class="btn-loading" style="display: none;">Creating account...</div>
          </button>
        </form>
        
        <div class="auth-footer">
          <p>By signing in, you agree to our Terms of Service and Privacy Policy</p>
        </div>
      </div>
    </div>
  `;

  // Set up auth form functionality after a brief delay to ensure DOM is ready
  setTimeout(() => {
    setupAuthForms();
  }, 100);
}

// Set up authentication forms
function setupAuthForms() {
  console.log("Setting up auth forms...");
  
  // Tab switching
  const signinTab = document.getElementById("signin-tab");
  const signupTab = document.getElementById("signup-tab");
  const signinForm = document.getElementById("signin-form");
  const signupForm = document.getElementById("signup-form");
  
  if (!signinTab || !signupTab || !signinForm || !signupForm) {
    console.error("Auth form elements not found in DOM");
    return;
  }
  
  signinTab.addEventListener("click", () => {
    console.log("Sign in tab clicked");
    switchAuthTab("signin");
  });
  
  signupTab.addEventListener("click", () => {
    console.log("Sign up tab clicked");
    switchAuthTab("signup");
  });

  // Sign in form
  signinForm.addEventListener("submit", (e) => {
    console.log("Sign in form submitted");
    handleSignIn(e);
  });
  
  // Sign up form
  signupForm.addEventListener("submit", (e) => {
    console.log("Sign up form submitted");
    handleSignUp(e);
  });
  
  // Toggle password visibility for sign in
  const toggleSigninPassword = document.getElementById("toggle-signin-password");
  const signinPasswordInput = document.getElementById("signin-password");
  if (toggleSigninPassword && signinPasswordInput) {
    toggleSigninPassword.addEventListener("click", () => {
      if (signinPasswordInput.type === "password") {
        signinPasswordInput.type = "text";
        toggleSigninPassword.textContent = "Hide";
      } else {
        signinPasswordInput.type = "password";
        toggleSigninPassword.textContent = "Show";
      }
    });
  }
  
  // Forgot password link
  const forgotPasswordLink = document.getElementById("forgot-password-link");
  if (forgotPasswordLink) {
    forgotPasswordLink.addEventListener("click", (e) => {
      e.preventDefault();
      console.log("Forgot password link clicked");
      switchAuthTab("forgot-password");
    });
  }
  
  // Back to sign in link
  const backToSigninLink = document.getElementById("back-to-signin-link");
  if (backToSigninLink) {
    backToSigninLink.addEventListener("click", (e) => {
      e.preventDefault();
      console.log("Back to sign in clicked");
      switchAuthTab("signin");
    });
  }
  
  // Forgot password form
  const forgotPasswordForm = document.getElementById("forgot-password-form");
  if (forgotPasswordForm) {
    forgotPasswordForm.addEventListener("submit", (e) => {
      console.log("Forgot password form submitted");
      handleForgotPassword(e);
    });
  }
  
  console.log("Auth forms setup complete");
}

// Switch between auth tabs
function switchAuthTab(tab) {
  const signinTab = document.getElementById("signin-tab");
  const signupTab = document.getElementById("signup-tab");
  const signinForm = document.getElementById("signin-form");
  const signupForm = document.getElementById("signup-form");
  const forgotPasswordForm = document.getElementById("forgot-password-form");
  
  if (tab === "signin") {
    signinTab.classList.add("active");
    signupTab.classList.remove("active");
    signinForm.style.display = "block";
    signupForm.style.display = "none";
    if (forgotPasswordForm) forgotPasswordForm.style.display = "none";
  } else if (tab === "signup") {
    signupTab.classList.add("active");
    signinTab.classList.remove("active");
    signupForm.style.display = "block";
    signinForm.style.display = "none";
    if (forgotPasswordForm) forgotPasswordForm.style.display = "none";
  } else if (tab === "forgot-password") {
    signinTab.classList.remove("active");
    signupTab.classList.remove("active");
    signinForm.style.display = "none";
    signupForm.style.display = "none";
    if (forgotPasswordForm) forgotPasswordForm.style.display = "block";
  }
  
  // Clear error and success messages
  document.getElementById("signin-error").textContent = "";
  document.getElementById("signup-error").textContent = "";
  const forgotError = document.getElementById("forgot-error");
  const forgotSuccess = document.getElementById("forgot-success");
  if (forgotError) forgotError.textContent = "";
  if (forgotSuccess) {
    forgotSuccess.textContent = "";
    forgotSuccess.style.display = "none";
  }
}

// Handle sign in
async function handleSignIn(e) {
  e.preventDefault();
  
  const submitBtn = e.target.querySelector('button[type="submit"]');
  const btnText = submitBtn.querySelector('.btn-text');
  const btnLoading = submitBtn.querySelector('.btn-loading');
  const errorDiv = document.getElementById("signin-error");
  
  // Show loading state
  btnText.style.display = 'none';
  btnLoading.style.display = 'inline';
  submitBtn.disabled = true;
  errorDiv.textContent = "";
  errorDiv.style.display = 'none';

  try {
    const email = document.getElementById("signin-email").value.trim();
    const password = document.getElementById("signin-password").value;
    
    console.log("Attempting sign in for:", email);
    const user = await loginUser(email, password);
    console.log("Sign in successful, user:", user.email);
    
    // Clear form
    document.getElementById("signin-email").value = "";
    document.getElementById("signin-password").value = "";
    
    // Navigation will be handled by auth state change
    
  } catch (error) {
    console.error("Sign in error:", error);
    errorDiv.textContent = error.message || "Sign in failed. Please try again.";
    errorDiv.style.display = 'block';
    errorDiv.style.color = '#ef4444';
    errorDiv.style.padding = '0.75rem';
    errorDiv.style.background = 'rgba(239, 68, 68, 0.1)';
    errorDiv.style.borderRadius = '6px';
    errorDiv.style.marginBottom = '1rem';
  } finally {
    // Reset button state
    btnText.style.display = 'inline';
    btnLoading.style.display = 'none';
    submitBtn.disabled = false;
  }
}

// Handle sign up
async function handleSignUp(e) {
  e.preventDefault();
  
  const submitBtn = e.target.querySelector('button[type="submit"]');
  const btnText = submitBtn.querySelector('.btn-text');
  const btnLoading = submitBtn.querySelector('.btn-loading');
  const errorDiv = document.getElementById("signup-error");
  
  // Show loading state
  btnText.style.display = 'none';
  btnLoading.style.display = 'inline';
  submitBtn.disabled = true;
  errorDiv.textContent = "";
  errorDiv.style.display = 'none';

  try {
    const name = document.getElementById("signup-name").value.trim();
    const email = document.getElementById("signup-email").value.trim();
    const password = document.getElementById("signup-password").value;
    const confirmPassword = document.getElementById("signup-confirm").value;
    
    // Validate passwords match
    if (password !== confirmPassword) {
      throw new Error("Passwords do not match");
    }
    
    console.log("Attempting sign up for:", email, "with name:", name);
    const user = await registerUser(email, password, name);
    console.log("Sign up successful, user:", user.email);
    
    // Clear form
    document.getElementById("signup-name").value = "";
    document.getElementById("signup-email").value = "";
    document.getElementById("signup-password").value = "";
    document.getElementById("signup-confirm").value = "";
    
    // Redirect to dashboard immediately after successful signup
    console.log("Redirecting to dashboard...");
    window.location.hash = "#dashboard";
    
  } catch (error) {
    console.error("Sign up error:", error);
    errorDiv.textContent = error.message || "Sign up failed. Please try again.";
    errorDiv.style.display = 'block';
    errorDiv.style.color = '#ef4444';
    errorDiv.style.padding = '0.75rem';
    errorDiv.style.background = 'rgba(239, 68, 68, 0.1)';
    errorDiv.style.borderRadius = '6px';
    errorDiv.style.marginBottom = '1rem';
  } finally {
    // Reset button state
    btnText.style.display = 'inline';
    btnLoading.style.display = 'none';
    submitBtn.disabled = false;
  }
}

// Handle forgot password
async function handleForgotPassword(e) {
  e.preventDefault();
  
  const { resetPassword } = await import('./auth.js');
  
  const submitBtn = e.target.querySelector('button[type="submit"]');
  const btnText = submitBtn.querySelector('.btn-text');
  const btnLoading = submitBtn.querySelector('.btn-loading');
  const errorDiv = document.getElementById("forgot-error");
  const successDiv = document.getElementById("forgot-success");
  
  // Show loading state
  btnText.style.display = 'none';
  btnLoading.style.display = 'inline';
  submitBtn.disabled = true;
  errorDiv.textContent = "";
  errorDiv.style.display = 'none';
  successDiv.textContent = "";
  successDiv.style.display = 'none';

  try {
    const email = document.getElementById("forgot-email").value.trim();
    
    console.log("Attempting to send reset email to:", email);
    await resetPassword(email);
    console.log("Reset email sent successfully");
    
    // Show success message
    successDiv.textContent = "Password reset link sent! Check your email inbox.";
    successDiv.style.display = 'block';
    successDiv.style.color = '#10b981';
    successDiv.style.padding = '0.75rem';
    successDiv.style.background = 'rgba(16, 185, 129, 0.1)';
    successDiv.style.borderRadius = '6px';
    successDiv.style.marginBottom = '1rem';
    
    // Clear form
    document.getElementById("forgot-email").value = "";
    
  } catch (error) {
    console.error("Forgot password error:", error);
    errorDiv.textContent = error.message || "Failed to send reset email. Please try again.";
    errorDiv.style.display = 'block';
    errorDiv.style.color = '#ef4444';
    errorDiv.style.padding = '0.75rem';
    errorDiv.style.background = 'rgba(239, 68, 68, 0.1)';
    errorDiv.style.borderRadius = '6px';
    errorDiv.style.marginBottom = '1rem';
  } finally {
    // Reset button state
    btnText.style.display = 'inline';
    btnLoading.style.display = 'none';
    submitBtn.disabled = false;
  }
}

// Clean up current page resources
function cleanupCurrentPage() {
  if (currentPage === "dashboard") {
    cleanupConsumptionListener();
  }
}

// Initialize the application when DOM is loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}

// Export for debugging
window.ElectriTrackApp = {
  currentUser: () => currentUser,
  currentPage: () => currentPage,
  auth: auth
};

// Make payment functions globally accessible
window.handlePayNow = handlePayNow;
window.handleAddPaymentMethod = handleAddPaymentMethod;
