// Configuration
const totalFrames = 240;
const images = [];
let loadedCount = 0;

// Easing variables for smooth scroll animation
let currentFrameIndex = 1;
let targetFrameIndex = 1;
const easeFactor = 0.08; // Lower value = smoother/more lag-behind, Higher value = snappier

// DOM Elements
const preloader = document.getElementById('preloader');
const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');
const canvas = document.getElementById('animation-canvas');
const ctx = canvas.getContext('2d');
const scrollContainer = document.querySelector('.scroll-container');
const heroOverlay = document.getElementById('hero-text-overlay');
const navInner = document.getElementById('nav-inner');
const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
const mobileMenu = document.getElementById('mobile-menu');


// Get image path for a specific frame index (1-240)
function getFrameUrl(index) {
  const formattedIndex = String(index).padStart(3, '0');
  return `./ezgif-4d419e441d626c2c-jpg/ezgif-frame-${formattedIndex}.jpg`;
}

// Set up Canvas size to fill container and support High-DPI (Retina) screens
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  
  // Set backing store dimensions to physical pixels
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  
  renderFrame(Math.round(currentFrameIndex));
}

// Draw the image onto the canvas preserving aspect ratio (Cover effect)
function renderFrame(index) {
  const img = images[index - 1];
  if (!img || !img.complete) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Enable high-quality image smoothing for sharp rendering
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const canvasWidth = canvas.width;
  const canvasHeight = canvas.height;
  const imgWidth = img.width;
  const imgHeight = img.height;

  // Aspect ratio calculation for "object-fit: cover"
  const imgRatio = imgWidth / imgHeight;
  const canvasRatio = canvasWidth / canvasHeight;

  let drawWidth, drawHeight, drawX, drawY;

  if (canvasRatio > imgRatio) {
    // Canvas is wider than image aspect ratio
    drawWidth = canvasWidth;
    drawHeight = canvasWidth / imgRatio;
    drawX = 0;
    drawY = (canvasHeight - drawHeight) / 2;
  } else {
    // Canvas is taller than image aspect ratio
    drawWidth = canvasHeight * imgRatio;
    drawHeight = canvasHeight;
    drawX = (canvasWidth - drawWidth) / 2;
    drawY = 0;
  }

  ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
}

// Preload all image frames
function preloadImages() {
  return new Promise((resolve) => {
    for (let i = 1; i <= totalFrames; i++) {
      const img = new Image();
      img.src = getFrameUrl(i);
      img.onload = () => {
        loadedCount++;
        const percent = Math.round((loadedCount / totalFrames) * 100);
        
        // Update preloader UI
        progressBar.style.width = `${percent}%`;
        progressText.textContent = `${percent}%`;

        if (loadedCount === totalFrames) {
          resolve();
        }
      };
      // In case of error, still advance to avoid blocking
      img.onerror = () => {
        loadedCount++;
        if (loadedCount === totalFrames) {
          resolve();
        }
      };
      images.push(img);
    }
  });
}

// Calculate target frame index based on scroll position with a visual buffer at the end
function updateTargetFrame() {
  const scrollTop = window.scrollY || window.pageYOffset;
  const maxScroll = scrollContainer.scrollHeight - window.innerHeight;
  
  if (maxScroll <= 0) return;

  const scrollFraction = Math.min(Math.max(scrollTop / maxScroll, 0), 1);
  
  // Map scroll fraction to animation progress, completing at 80% scroll (0.8)
  // This leaves 20% scroll space as a visual buffer for the animation to fully settle
  const animationEndPercent = 0.8;
  const animationProgress = Math.min(scrollFraction / animationEndPercent, 1);
  
  // Map progress to frames (1 to 240)
  targetFrameIndex = animationProgress * (totalFrames - 1) + 1;
}

// Update hero text overlay opacity and position based on eased scroll progress
function updateOverlayText() {
  if (!heroOverlay) return;
  const easedScrollFraction = ((currentFrameIndex - 1) / (totalFrames - 1)) * 0.8;
  const progressRatio = Math.min(easedScrollFraction / 0.3, 1); // 0 at top, 1 at 30% scroll
  const opacity = 1 - progressRatio;
  const translateY = -progressRatio * 30; // move up by 30px
  
  heroOverlay.style.opacity = opacity;
  heroOverlay.style.transform = `translateY(${translateY}px)`;
  heroOverlay.style.visibility = opacity === 0 ? 'hidden' : 'visible';
}

// Smooth rendering tick loop
function tick() {
  // LERP logic for frame index smoothing
  const diff = targetFrameIndex - currentFrameIndex;
  
  if (Math.abs(diff) > 0.01) {
    currentFrameIndex += diff * easeFactor;
    renderFrame(Math.round(currentFrameIndex));
    updateOverlayText();
  } else if (Math.round(currentFrameIndex) !== Math.round(targetFrameIndex)) {
    // Snap to target if very close
    currentFrameIndex = targetFrameIndex;
    renderFrame(Math.round(currentFrameIndex));
    updateOverlayText();
  }
  
  requestAnimationFrame(tick);
}

// Initialization
async function init() {
  // 1. Preload all images
  await preloadImages();
  
  // 2. Hide preloader and enable body scrolling
  preloader.classList.add('fade-out');
  document.body.style.overflow = 'visible';
  
  // 3. Set up initial canvas size
  resizeCanvas();
  updateTargetFrame();
  updateOverlayText();
  
  // 4. Start loop
  requestAnimationFrame(tick);
  
  // 5. Setup event listeners
  window.addEventListener('scroll', () => {
    updateTargetFrame();
    updateHeaderScroll();
    updateActiveNavLink();
  });
  
  window.addEventListener('resize', resizeCanvas);

  // Initial header state check
  updateHeaderScroll();
  updateActiveNavLink();

  // Mobile menu toggle
  if (mobileMenuToggle && mobileMenu) {
    mobileMenuToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      mobileMenu.classList.toggle('hidden');
    });

    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
      if (!mobileMenu.contains(e.target) && e.target !== mobileMenuToggle && !mobileMenuToggle.contains(e.target)) {
        mobileMenu.classList.add('hidden');
      }
    });
  }
}

// Change header background and border on scroll
function updateHeaderScroll() {
  if (!navInner) return;
  if (window.scrollY > 50) {
    navInner.classList.remove('bg-transparent', 'border-transparent');
    navInner.classList.add('bg-white/85', 'backdrop-blur-md', 'border-outline-variant/30', 'soft-shadow');
  } else {
    navInner.classList.add('bg-transparent', 'border-transparent');
    navInner.classList.remove('bg-white/85', 'backdrop-blur-md', 'border-outline-variant/30', 'soft-shadow');
  }
}

// Update active navigation link on scroll (ScrollSpy)
function updateActiveNavLink() {
  const scrollPos = window.scrollY || window.pageYOffset;
  const featuresSection = document.getElementById('features');
  const nutritionSection = document.getElementById('nutrition');
  const footerSection = document.getElementById('footer');
  
  let activeSection = 'home';
  
  // Checking section boundaries with offset
  const featuresOffset = featuresSection ? featuresSection.offsetTop - 180 : 99999;
  const nutritionOffset = nutritionSection ? nutritionSection.offsetTop - 180 : 99999;
  const footerOffset = footerSection ? footerSection.offsetTop - 250 : 99999;
  
  if (scrollPos >= footerOffset) {
    activeSection = 'contact';
  } else if (scrollPos >= nutritionOffset) {
    activeSection = 'nutrition';
  } else if (scrollPos >= featuresOffset) {
    activeSection = 'features';
  } else {
    activeSection = 'home';
  }
  
  const navLinks = document.querySelectorAll('.nav-link-item');
  navLinks.forEach(link => {
    const target = link.getAttribute('data-target');
    if (target === activeSection) {
      link.classList.remove('text-on-surface');
      link.classList.add('text-primary');
    } else {
      link.classList.remove('text-primary');
      link.classList.add('text-on-surface');
    }
  });
}

// Run init when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
  // Prevent scrolling during preload phase
  document.body.style.overflow = 'hidden';
  init();
});
