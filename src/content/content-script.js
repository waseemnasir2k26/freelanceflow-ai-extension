// FreelanceFlow AI - Content Script
// Detects input fields and provides enhancement overlay

(function() {
  'use strict';

  // Prevent double initialization
  if (window.__freelanceFlowInitialized) return;
  window.__freelanceFlowInitialized = true;

  // Platform-specific input field selectors
  const PLATFORM_SELECTORS = {
    fiverr: {
      messageInput: [
        // Fiverr inbox textarea
        'textarea[class*="textarea"]',
        'textarea[class*="message"]',
        'textarea[placeholder*="message"]',
        'textarea[placeholder*="Message"]',
        'textarea[placeholder*="Type"]',
        // Fiverr contenteditable
        '[contenteditable="true"]',
        // Fiverr inbox specific
        '.inbox-message-input textarea',
        '.message-body textarea',
        '[data-testid="message-input"]',
        // Generic fallbacks
        'textarea'
      ].join(', '),
      platform: 'Fiverr'
    },
    upwork: {
      messageInput: '.up-textarea, [data-test="message-input"], .air3-textarea, textarea[name="message"], textarea[placeholder*="message"], [contenteditable="true"]',
      platform: 'Upwork'
    },
    linkedin: {
      messageInput: '.msg-form__contenteditable, [contenteditable="true"][role="textbox"], [contenteditable="true"]',
      platform: 'LinkedIn'
    },
    gmail: {
      messageInput: '[aria-label="Message Body"], .Am.Al.editable, [g_editable="true"], [contenteditable="true"]',
      platform: 'Gmail'
    }
  };

  // State
  let currentPlatform = null;
  let currentInputElement = null;
  let overlay = null;
  let isOverlayVisible = false;
  let serviceProfiles = [];
  let currentProfileId = 'web-dev';
  let currentToneId = 'professional';
  let platformEnabled = true; // Whether extension is enabled for this platform

  // Detect platform from hostname
  function detectPlatform() {
    const hostname = window.location.hostname.toLowerCase();

    if (hostname.includes('fiverr.com')) return 'fiverr';
    if (hostname.includes('upwork.com')) return 'upwork';
    if (hostname.includes('linkedin.com')) return 'linkedin';
    if (hostname.includes('mail.google.com')) return 'gmail';

    return null;
  }

  // Check if this platform is enabled
  async function isPlatformEnabled(platform) {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'GET_PLATFORM_ENABLED',
        platform: platform
      });
      return response.enabled !== false; // default to true if not set
    } catch (error) {
      console.warn('FreelanceFlow AI: Could not check platform status, defaulting to enabled');
      return true;
    }
  }

  // Listen for platform toggle changes from popup
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'PLATFORM_TOGGLED') {
      if (message.platform === currentPlatform) {
        platformEnabled = message.enabled;
        if (!platformEnabled) {
          // Disable: hide overlay and remove all field enhancements
          hideOverlay();
          disableAllFields();
          console.log(`FreelanceFlow AI: Disabled on ${currentPlatform}`);
        } else {
          // Re-enable: scan for input fields again
          scanForInputFields();
          console.log(`FreelanceFlow AI: Re-enabled on ${currentPlatform}`);
        }
      }
    }
    sendResponse({ ok: true });
    return true;
  });

  // Remove enhancements from all fields
  function disableAllFields() {
    document.querySelectorAll('[data-ff-enabled]').forEach(el => {
      el.removeAttribute('data-ff-enabled');
      el.style.boxShadow = '';
    });
  }

  // Create the overlay UI
  function createOverlay() {
    if (overlay) return overlay;

    const container = document.createElement('div');
    container.id = 'ff-overlay-root';
    container.innerHTML = `
      <div id="freelanceflow-overlay" class="ff-hidden">
        <div class="ff-overlay-container">
          <div class="ff-header">
            <span class="ff-logo">FreelanceFlow AI</span>
            <div class="ff-header-actions">
              <button class="ff-minimize" id="ff-minimize" title="Minimize">_</button>
              <button class="ff-close" id="ff-close" title="Close">&times;</button>
            </div>
          </div>

          <div class="ff-body">
            <div class="ff-controls">
              <select id="ff-service-select" class="ff-select" title="Service Profile">
                <option value="">Loading profiles...</option>
              </select>
              <select id="ff-tone-select" class="ff-select" title="Tone">
                <option value="professional">Professional</option>
                <option value="friendly">Friendly & Warm</option>
                <option value="business">Business Developer</option>
                <option value="calm">Calm & Reassuring</option>
                <option value="upselling">Subtle Upselling</option>
                <option value="curious">Question-Focused</option>
              </select>
            </div>

            <div class="ff-section">
              <label>Original Message</label>
              <div id="ff-original" class="ff-message-box ff-original-box">
                <span class="ff-placeholder">Type a message in the input field...</span>
              </div>
            </div>

            <div class="ff-section">
              <label>Enhanced Message</label>
              <div id="ff-enhanced" class="ff-message-box ff-enhanced-box">
                <span class="ff-placeholder">Click "Enhance" to improve your message</span>
              </div>
            </div>

            <div id="ff-loading" class="ff-loading ff-hidden">
              <div class="ff-spinner"></div>
              <span>Enhancing your message...</span>
            </div>

            <div id="ff-error" class="ff-error ff-hidden"></div>
          </div>

          <div class="ff-actions">
            <button id="ff-enhance" class="ff-btn ff-btn-primary">
              Enhance
            </button>
            <button id="ff-apply" class="ff-btn ff-btn-success" disabled>
              Use This
            </button>
            <button id="ff-copy" class="ff-btn ff-btn-secondary" disabled>
              Copy
            </button>
          </div>

          <div class="ff-footer">
            <span class="ff-status" id="ff-status">Ready</span>
            <span class="ff-hint">Ctrl+E to enhance</span>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(container);
    overlay = container.querySelector('#freelanceflow-overlay');

    setupOverlayEvents();
    loadProfilesIntoSelect();

    return overlay;
  }

  // Setup overlay event handlers
  function setupOverlayEvents() {
    // Close button
    document.getElementById('ff-close').addEventListener('click', hideOverlay);

    // Minimize button
    document.getElementById('ff-minimize').addEventListener('click', () => {
      overlay.classList.toggle('ff-minimized');
    });

    // Enhance button
    document.getElementById('ff-enhance').addEventListener('click', handleEnhance);

    // Apply button
    document.getElementById('ff-apply').addEventListener('click', applyEnhanced);

    // Copy button
    document.getElementById('ff-copy').addEventListener('click', copyEnhanced);

    // Service select
    document.getElementById('ff-service-select').addEventListener('change', (e) => {
      currentProfileId = e.target.value;
      chrome.runtime.sendMessage({ type: 'SET_ACTIVE_PROFILE', profileId: currentProfileId });
    });

    // Tone select
    document.getElementById('ff-tone-select').addEventListener('change', (e) => {
      currentToneId = e.target.value;
    });

    // Make overlay draggable
    makeDraggable(overlay.querySelector('.ff-header'));

    // Click outside to minimize (not close)
    document.addEventListener('click', (e) => {
      if (isOverlayVisible && !overlay.contains(e.target) && e.target !== currentInputElement) {
        overlay.classList.add('ff-minimized');
      }
    });
  }

  // Load service profiles into select
  async function loadProfilesIntoSelect() {
    try {
      const profiles = await chrome.runtime.sendMessage({ type: 'GET_PROFILES' });
      const activeProfile = await chrome.runtime.sendMessage({ type: 'GET_ACTIVE_PROFILE' });

      serviceProfiles = profiles;
      currentProfileId = activeProfile?.id || 'web-dev';

      const select = document.getElementById('ff-service-select');
      select.innerHTML = profiles.map(p =>
        `<option value="${p.id}" ${p.id === currentProfileId ? 'selected' : ''}>${p.name}</option>`
      ).join('');
    } catch (error) {
      console.error('Failed to load profiles:', error);
    }
  }

  // Show overlay near input element
  function showOverlay(inputElement) {
    if (!platformEnabled) return; // Don't show if platform is disabled
    if (!overlay) createOverlay();

    currentInputElement = inputElement;
    isOverlayVisible = true;

    // Position overlay near the input
    positionOverlay(inputElement);

    // Update original message display
    updateOriginalDisplay();

    overlay.classList.remove('ff-hidden', 'ff-minimized');
  }

  function hideOverlay() {
    if (overlay) {
      overlay.classList.add('ff-hidden');
    }
    isOverlayVisible = false;
  }

  // Position overlay intelligently
  function positionOverlay(element) {
    const rect = element.getBoundingClientRect();
    const overlayContainer = overlay.querySelector('.ff-overlay-container');
    const overlayRect = overlayContainer.getBoundingClientRect();

    let top = rect.bottom + 10;
    let left = rect.left;

    // Keep within viewport
    if (top + overlayRect.height > window.innerHeight) {
      top = rect.top - overlayRect.height - 10;
    }
    if (left + overlayRect.width > window.innerWidth) {
      left = window.innerWidth - overlayRect.width - 20;
    }
    if (left < 10) left = 10;
    if (top < 10) top = 10;

    overlay.style.top = `${top}px`;
    overlay.style.left = `${left}px`;
  }

  // Make element draggable
  function makeDraggable(handle) {
    let isDragging = false;
    let startX, startY, startLeft, startTop;

    handle.addEventListener('mousedown', (e) => {
      if (e.target.tagName === 'BUTTON') return;

      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      startLeft = overlay.offsetLeft;
      startTop = overlay.offsetTop;

      handle.style.cursor = 'grabbing';
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;

      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;

      overlay.style.left = `${startLeft + deltaX}px`;
      overlay.style.top = `${startTop + deltaY}px`;
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
      handle.style.cursor = 'grab';
    });
  }

  // Get text from input element
  function getInputText(element) {
    if (!element) return '';

    if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT') {
      return element.value;
    }

    // ContentEditable
    return element.innerText || element.textContent || '';
  }

  // Set text in input element
  function setInputText(element, text) {
    if (!element) return;

    if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT') {
      element.value = text;
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      // ContentEditable
      element.innerText = text;
      element.dispatchEvent(new InputEvent('input', { bubbles: true, data: text }));
    }

    element.focus();
  }

  // Update original message display
  function updateOriginalDisplay() {
    const text = getInputText(currentInputElement);
    const originalBox = document.getElementById('ff-original');

    if (text.trim()) {
      originalBox.innerHTML = escapeHtml(text);
      originalBox.classList.remove('ff-empty');
    } else {
      originalBox.innerHTML = '<span class="ff-placeholder">Type a message in the input field...</span>';
      originalBox.classList.add('ff-empty');
    }
  }

  // Handle enhance button click
  async function handleEnhance() {
    const text = getInputText(currentInputElement);

    if (!text.trim()) {
      showError('Please type a message first');
      return;
    }

    const enhanceBtn = document.getElementById('ff-enhance');
    const loadingEl = document.getElementById('ff-loading');
    const enhancedBox = document.getElementById('ff-enhanced');

    // UI state: loading
    enhanceBtn.disabled = true;
    loadingEl.classList.remove('ff-hidden');
    enhancedBox.innerHTML = '';
    hideError();
    setStatus('Enhancing...');

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'ENHANCE_MESSAGE',
        text: text,
        profileId: currentProfileId,
        toneId: currentToneId
      });

      if (response.error) {
        throw new Error(response.error);
      }

      // Display enhanced message
      enhancedBox.innerHTML = escapeHtml(response.enhanced);
      enhancedBox.classList.remove('ff-empty');

      // Enable action buttons
      document.getElementById('ff-apply').disabled = false;
      document.getElementById('ff-copy').disabled = false;

      setStatus(`Enhanced with ${response.profileUsed} (${response.toneUsed})`);

    } catch (error) {
      console.error('Enhancement failed:', error);
      showError(error.message || 'Enhancement failed');
      enhancedBox.innerHTML = '<span class="ff-placeholder">Enhancement failed</span>';
    } finally {
      enhanceBtn.disabled = false;
      loadingEl.classList.add('ff-hidden');
    }
  }

  // Apply enhanced message to input
  function applyEnhanced() {
    const enhancedBox = document.getElementById('ff-enhanced');
    const text = enhancedBox.innerText;

    if (text && currentInputElement) {
      setInputText(currentInputElement, text);
      setStatus('Message applied!');

      // Keep overlay open but minimized
      setTimeout(() => {
        overlay.classList.add('ff-minimized');
      }, 1000);
    }
  }

  // Copy enhanced message
  async function copyEnhanced() {
    const enhancedBox = document.getElementById('ff-enhanced');
    const text = enhancedBox.innerText;

    if (text) {
      await navigator.clipboard.writeText(text);
      setStatus('Copied to clipboard!');
    }
  }

  // Status helpers
  function setStatus(text) {
    const statusEl = document.getElementById('ff-status');
    if (statusEl) statusEl.textContent = text;
  }

  function showError(message) {
    const errorEl = document.getElementById('ff-error');
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.classList.remove('ff-hidden');
    }
    setStatus('Error');
  }

  function hideError() {
    const errorEl = document.getElementById('ff-error');
    if (errorEl) errorEl.classList.add('ff-hidden');
  }

  // Escape HTML
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML.replace(/\n/g, '<br>');
  }

  // Debounce helper
  function debounce(func, wait) {
    let timeout;
    return function(...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => func.apply(this, args), wait);
    };
  }

  // Enable FreelanceFlow on an input element
  function enableInputField(element) {
    if (element.dataset.ffEnabled) return;
    if (!platformEnabled) return; // Don't enable if platform is off
    element.dataset.ffEnabled = 'true';

    console.log('FreelanceFlow AI: Input field enabled successfully');

    // Visual indicator - subtle indigo border
    element.style.boxShadow = '0 0 0 2px rgba(99, 102, 241, 0.3)';

    // Focus handler - show overlay
    element.addEventListener('focus', () => {
      if (!platformEnabled) return;
      console.log('FreelanceFlow AI: Input focused - showing overlay');
      showOverlay(element);
    });

    // Click handler as backup for focus
    element.addEventListener('click', () => {
      if (!platformEnabled) return;
      if (!isOverlayVisible) {
        console.log('FreelanceFlow AI: Input clicked - showing overlay');
        showOverlay(element);
      }
    });

    // Input handler - update original display
    element.addEventListener('input', debounce(() => {
      if (currentInputElement === element && isOverlayVisible) {
        updateOriginalDisplay();
      }
    }, 300));

    // Keyboard shortcut - Ctrl+E
    element.addEventListener('keydown', (e) => {
      if (!platformEnabled) return;
      if (e.ctrlKey && !e.shiftKey && !e.altKey && (e.key === 'e' || e.key === 'E')) {
        e.preventDefault();
        e.stopPropagation();
        console.log('FreelanceFlow AI: Ctrl+E pressed - enhancing');
        showOverlay(element);
        handleEnhance();
      }
    });

  }

  // Find and enable input fields
  function scanForInputFields() {
    if (!currentPlatform) return;
    if (!platformEnabled) return; // Skip scanning if disabled

    const selectors = PLATFORM_SELECTORS[currentPlatform];
    if (!selectors) return;

    const inputs = document.querySelectorAll(selectors.messageInput);

    if (inputs.length > 0) {
      console.log(`FreelanceFlow AI: Found ${inputs.length} input field(s)`);
    }

    inputs.forEach((input, index) => {
      // Skip very small elements or hidden elements
      const rect = input.getBoundingClientRect();
      if (rect.width < 50 || rect.height < 20) return;

      // Skip elements that are not visible
      const style = window.getComputedStyle(input);
      if (style.display === 'none' || style.visibility === 'hidden') return;

      console.log(`FreelanceFlow AI: Enabling input #${index}:`, input.tagName, input.className);
      enableInputField(input);
    });
  }

  // Initialize
  async function init() {
    currentPlatform = detectPlatform();

    if (!currentPlatform) {
      console.log('FreelanceFlow AI: Not a supported platform');
      return;
    }

    // Check if this platform is enabled by the user
    platformEnabled = await isPlatformEnabled(currentPlatform);

    if (!platformEnabled) {
      console.log(`FreelanceFlow AI: Extension is disabled for ${currentPlatform}`);
      return;
    }

    console.log(`FreelanceFlow AI: Initialized on ${currentPlatform}`);
    console.log(`FreelanceFlow AI: Using selectors: ${PLATFORM_SELECTORS[currentPlatform].messageInput}`);

    // Initial scan
    scanForInputFields();

    // Watch for dynamic content (SPAs like Fiverr)
    const observer = new MutationObserver(debounce(() => {
      scanForInputFields();
    }, 300));

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'contenteditable']
    });

    // Create overlay (hidden initially)
    createOverlay();

    // Re-scan periodically for Fiverr's dynamic loading
    setInterval(() => {
      scanForInputFields();
    }, 2000);

    // Global keyboard shortcut - Ctrl+E
    document.addEventListener('keydown', (e) => {
      if (!platformEnabled) return;
      if (e.ctrlKey && !e.shiftKey && !e.altKey && (e.key === 'e' || e.key === 'E')) {
        // Find active element or use current input
        const activeEl = document.activeElement;
        const isInput = activeEl && (
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.tagName === 'INPUT' ||
          activeEl.contentEditable === 'true'
        );

        if (isInput && activeEl.dataset.ffEnabled) {
          e.preventDefault();
          e.stopPropagation();
          console.log('FreelanceFlow AI: Global Ctrl+E triggered');
          showOverlay(activeEl);
          setTimeout(() => handleEnhance(), 100);
        }
      }
    }, true);

    console.log('FreelanceFlow AI: Setup complete - watching for input fields');
  }

  // Run when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
