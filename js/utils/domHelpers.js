// domHelpers.js
// Utility functions for DOM manipulation and event handling

export const domHelpers = {
    /**
     * Create an element with optional attributes and content
     * @param {string} tag - HTML tag name
     * @param {Object} attributes - Element attributes
     * @param {string} content - Inner content
     * @returns {HTMLElement}
     */
    createElement(tag, attributes = {}, content = '') {
        const element = document.createElement(tag);
        
        // Set attributes
        Object.entries(attributes).forEach(([key, value]) => {
            if (key === 'className') {
                element.className = value;
            } else if (key === 'dataset') {
                Object.entries(value).forEach(([dataKey, dataValue]) => {
                    element.dataset[dataKey] = dataValue;
                });
            } else {
                element.setAttribute(key, value);
            }
        });
        
        // Set content
        if (content) {
            element.innerHTML = content;
        }
        
        return element;
    },

    /**
     * Safely query an element
     * @param {string} selector - CSS selector
     * @param {HTMLElement} parent - Parent element (optional)
     * @returns {HTMLElement|null}
     */
    query(selector, parent = document) {
        return parent.querySelector(selector);
    },

    /**
     * Safely query multiple elements
     * @param {string} selector - CSS selector
     * @param {HTMLElement} parent - Parent element (optional)
     * @returns {NodeList}
     */
    queryAll(selector, parent = document) {
        return parent.querySelectorAll(selector);
    },

    /**
     * Add event listener with automatic cleanup tracking
     * @param {HTMLElement} element - Target element
     * @param {string} event - Event type
     * @param {Function} handler - Event handler
     * @param {Object} options - Event options
     */
    addEventListenerWithCleanup(element, event, handler, options = {}) {
        element.addEventListener(event, handler, options);
        
        // Store for potential cleanup
        if (!element._eventListeners) {
            element._eventListeners = [];
        }
        element._eventListeners.push({ event, handler, options });
    },

    /**
     * Remove all event listeners from an element
     * @param {HTMLElement} element - Target element
     */
    removeAllEventListeners(element) {
        if (element._eventListeners) {
            element._eventListeners.forEach(({ event, handler, options }) => {
                element.removeEventListener(event, handler, options);
            });
            element._eventListeners = [];
        }
    },

    /**
     * Add CSS class with animation support
     * @param {HTMLElement} element - Target element
     * @param {string} className - Class to add
     */
    addClass(element, className) {
        element.classList.add(className);
    },

    /**
     * Remove CSS class
     * @param {HTMLElement} element - Target element
     * @param {string} className - Class to remove
     */
    removeClass(element, className) {
        element.classList.remove(className);
    },

    /**
     * Toggle CSS class
     * @param {HTMLElement} element - Target element
     * @param {string} className - Class to toggle
     */
    toggleClass(element, className) {
        element.classList.toggle(className);
    },

    /**
     * Animate element insertion
     * @param {HTMLElement} element - Element to animate
     * @param {string} animationClass - Animation CSS class
     */
    animateIn(element, animationClass = 'new-task') {
        element.classList.add(animationClass);
        
        // Remove animation class after animation completes
        setTimeout(() => {
            element.classList.remove(animationClass);
        }, 300);
    },

    /**
     * Show success feedback message
     * @param {string} message - Success message
     */
    showSuccessFeedback(message) {
        const feedback = this.createElement('div', {
            className: 'success-feedback'
        }, message);
        
        document.body.appendChild(feedback);
        
        // Remove after 3 seconds
        setTimeout(() => {
            if (document.body.contains(feedback)) {
                document.body.removeChild(feedback);
            }
        }, 3000);
    }
};