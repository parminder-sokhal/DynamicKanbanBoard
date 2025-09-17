import { StorageManager } from './modules/StorageManager.js';
import { TaskManager } from './modules/TaskManager.js';
import { UIRenderer } from './modules/UIRenderer.js';
import { DragDropHandler } from './modules/DragDropHandler.js';
import { EventHandler } from './modules/EventHandler.js';
import { domHelpers } from './utils/domHelpers.js';


class KanbanApp {
    constructor() {
        this.storageManager = null;
        this.taskManager = null;
        this.uiRenderer = null;
        this.dragDropHandler = null;
        this.eventHandler = null;
        
        this.isInitialized = false;
        this.initializationError = null;
    }

    
    async init() {
        try {
            console.log('🚀 Initializing Kanban Board Application...');
            
            // Show loading state
            this.showLoadingState();
            
            // Initialize core modules in dependency order
            await this.initializeModules();
            
            // Setup initial UI state
            await this.setupInitialState();
            
            // Setup error handling
            this.setupErrorHandling();
            
            // Mark as initialized
            this.isInitialized = true;
            
            // Hide loading state
            this.hideLoadingState();
            
            console.log('✅ Kanban Board Application initialized successfully');
            
            // Show welcome message for first-time users
            this.showWelcomeMessageIfNeeded();
            
        } catch (error) {
            this.initializationError = error;
            console.error('❌ Failed to initialize Kanban Board Application:', error);
            this.showInitializationError(error);
        }
    }

    /**
     * Initialize all modules in the correct order
     */
    async initializeModules() {
        // 1. Storage Manager (no dependencies)
        this.storageManager = new StorageManager();
        console.log('📦 StorageManager initialized');

        // 2. Task Manager (depends on StorageManager)
        this.taskManager = new TaskManager(this.storageManager);
        console.log('📋 TaskManager initialized');

        // 3. UI Renderer (depends on TaskManager)
        this.uiRenderer = new UIRenderer(this.taskManager);
        console.log('🎨 UIRenderer initialized');

        // 4. Drag Drop Handler (depends on TaskManager and UIRenderer)
        this.dragDropHandler = new DragDropHandler(this.taskManager, this.uiRenderer);
        console.log('🖱️  DragDropHandler initialized');

        // 5. Event Handler (depends on all other modules)
        this.eventHandler = new EventHandler(
            this.taskManager,
            this.uiRenderer,
            this.dragDropHandler
        );
        console.log('⚡ EventHandler initialized');
    }

    /**
     * Setup initial application state
     */
    async setupInitialState() {
        // Render existing tasks
        this.uiRenderer.renderTasks();
        
        // Focus on the title input
        const titleInput = domHelpers.query('#taskTitle');
        if (titleInput) {
            // Use setTimeout to ensure proper focus after initialization
            setTimeout(() => {
                titleInput.focus();
            }, 100);
        }

        // Log initial statistics
        const stats = this.taskManager.getStatistics();
        console.log('📊 Initial task statistics:', stats);
    }

    /**
     * Setup global error handling
     */
    setupErrorHandling() {
        // Handle unhandled promise rejections
        window.addEventListener('unhandledrejection', (event) => {
            console.error('Unhandled promise rejection:', event.reason);
            this.handleGlobalError(event.reason);
        });

        // Handle general errors
        window.addEventListener('error', (event) => {
            console.error('Global error:', event.error);
            this.handleGlobalError(event.error);
        });
    }

    /**
     * Handle global errors
     * @param {Error} error - The error that occurred
     */
    handleGlobalError(error) {
        // Log error details
        console.error('Global error handler triggered:', {
            message: error.message,
            stack: error.stack,
            timestamp: new Date().toISOString()
        });

        // Don't show error to user for minor issues
        if (this.isMinorError(error)) {
            return;
        }

        // Show user-friendly error message
        this.showUserError('Something went wrong. Please refresh the page and try again.');
    }

    /**
     * Check if an error is minor and shouldn't interrupt user experience
     * @param {Error} error - Error to check
     * @returns {boolean} True if error is minor
     */
    isMinorError(error) {
        const minorErrorPatterns = [
            'Non-Error promise rejection captured',
            'ResizeObserver loop limit exceeded',
            'Script error'
        ];

        return minorErrorPatterns.some(pattern => 
            error.message && error.message.includes(pattern)
        );
    }

    /**
     * Show loading state
     */
    showLoadingState() {
        const loadingElement = domHelpers.createElement('div', {
            id: 'app-loading',
            style: `
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(255, 255, 255, 0.9);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 9999;
                font-size: 1.2rem;
                color: #4f46e5;
            `
        }, 'Loading Kanban Board...');

        document.body.appendChild(loadingElement);
    }

    /**
     * Hide loading state
     */
    hideLoadingState() {
        const loadingElement = domHelpers.query('#app-loading');
        if (loadingElement) {
            loadingElement.remove();
        }
    }

    /**
     * Show initialization error
     * @param {Error} error - Initialization error
     */
    showInitializationError(error) {
        this.hideLoadingState();
        
        const errorElement = domHelpers.createElement('div', {
            style: `
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: white;
                border: 2px solid #ef4444;
                border-radius: 8px;
                padding: 2rem;
                text-align: center;
                box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
                max-width: 400px;
                z-index: 10000;
            `
        }, `
            <h3 style="color: #ef4444; margin: 0 0 1rem 0;">Initialization Failed</h3>
            <p style="margin: 0 0 1rem 0; color: #6b7280;">${error.message}</p>
            <button onclick="window.location.reload()" style="
                background: #4f46e5;
                color: white;
                border: none;
                padding: 0.75rem 1.5rem;
                border-radius: 6px;
                cursor: pointer;
                font-size: 0.9rem;
            ">Reload Page</button>
        `);

        document.body.appendChild(errorElement);
    }

    /**
     * Show user-friendly error message
     * @param {string} message - Error message to display
     */
    showUserError(message) {
        // Create error notification
        const errorNotification = domHelpers.createElement('div', {
            style: `
                position: fixed;
                top: 20px;
                right: 20px;
                background: #fef2f2;
                border: 1px solid #fecaca;
                border-left: 4px solid #ef4444;
                border-radius: 6px;
                padding: 1rem;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
                z-index: 1000;
                max-width: 400px;
            `
        }, `
            <div style="display: flex; align-items: center; gap: 0.5rem;">
                <span style="color: #ef4444; font-weight: 600;">⚠️ Error</span>
                <button onclick="this.parentElement.parentElement.remove()" style="
                    margin-left: auto;
                    background: none;
                    border: none;
                    font-size: 1.2rem;
                    cursor: pointer;
                    color: #6b7280;
                ">×</button>
            </div>
            <p style="margin: 0.5rem 0 0 0; color: #374151; font-size: 0.9rem;">${message}</p>
        `);

        document.body.appendChild(errorNotification);

        // Auto-remove after 10 seconds
        setTimeout(() => {
            if (document.body.contains(errorNotification)) {
                errorNotification.remove();
            }
        }, 10000);
    }

    /**
     * Show welcome message for first-time users
     */
    showWelcomeMessageIfNeeded() {
        const tasks = this.taskManager.getAllTasks();
        const hasSeenWelcome = localStorage.getItem('kanban_welcome_seen');
        
        if (tasks.length === 0 && !hasSeenWelcome) {
            domHelpers.showSuccessFeedback('Welcome! Create your first task to get started.');
            localStorage.setItem('kanban_welcome_seen', 'true');
        }
    }

    /**
     * Get application status
     * @returns {Object} Application status information
     */
    getStatus() {
        return {
            initialized: this.isInitialized,
            error: this.initializationError,
            modules: {
                storageManager: !!this.storageManager,
                taskManager: !!this.taskManager,
                uiRenderer: !!this.uiRenderer,
                dragDropHandler: !!this.dragDropHandler,
                eventHandler: !!this.eventHandler
            },
            tasks: this.taskManager ? this.taskManager.getStatistics() : null,
            storage: this.storageManager ? this.storageManager.getStorageInfo() : null
        };
    }

    /**
     * Cleanup application resources
     */
    cleanup() {
        if (this.eventHandler) {
            this.eventHandler.cleanup();
        }
        
        console.log('🧹 Kanban Board Application cleaned up');
    }

    /**
     * Restart application
     */
    async restart() {
        console.log('🔄 Restarting Kanban Board Application...');
        
        // Cleanup existing resources
        this.cleanup();
        
        // Reset state
        this.isInitialized = false;
        this.initializationError = null;
        
        // Reinitialize
        await this.init();
    }
}

/**
 * Initialize the application when DOM is ready
 */
document.addEventListener('DOMContentLoaded', async () => {
    // Create global app instance
    window.kanbanApp = new KanbanApp();
    
    // Initialize the application
    await window.kanbanApp.init();
    
    // Expose app status to console for debugging
    console.log('🔍 App Status:', window.kanbanApp.getStatus());
    
    // Add development helpers in console
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        console.log('🛠️  Development mode detected');
        console.log('💡 Available commands:');
        console.log('  - kanbanApp.getStatus() - Get app status');
        console.log('  - kanbanApp.restart() - Restart app');
        console.log('  - kanbanApp.taskManager.getStatistics() - Get task stats');
        console.log('  - kanbanApp.storageManager.exportTasks() - Export tasks');
    }
});

// Handle page unload
window.addEventListener('beforeunload', () => {
    if (window.kanbanApp) {
        window.kanbanApp.cleanup();
    }
});