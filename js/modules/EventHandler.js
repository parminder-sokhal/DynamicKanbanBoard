// EventHandler.js
// Manages all event listeners and handlers for user interactions
import { domHelpers } from '../utils/domHelpers.js';

export class EventHandler {
    constructor(taskManager, uiRenderer, dragDropHandler) {
        this.taskManager = taskManager;
        this.uiRenderer = uiRenderer;
        this.dragDropHandler = dragDropHandler;
        
        // Form elements
        this.taskForm = domHelpers.query('#taskForm');
        this.titleInput = domHelpers.query('#taskTitle');
        this.descriptionInput = domHelpers.query('#taskDescription');
        
        this.initializeEventListeners();
    }

    /**
     * Initialize all event listeners
     */
    initializeEventListeners() {
        this.setupFormEvents();
        this.setupCustomEvents();
        this.setupKeyboardEvents();
        this.setupWindowEvents();
    }

    /**
     * Setup form-related event listeners
     */
    setupFormEvents() {
        // Task creation form
        if (this.taskForm) {
            this.taskForm.addEventListener('submit', (e) => {
                this.handleTaskFormSubmit(e);
            });
        }

        // Auto-resize textarea
        if (this.descriptionInput) {
            this.descriptionInput.addEventListener('input', (e) => {
                this.autoResizeTextarea(e.target);
            });
        }

        // Form validation feedback
        [this.titleInput, this.descriptionInput].forEach(input => {
            if (input) {
                input.addEventListener('blur', (e) => {
                    this.validateFormField(e.target);
                });
            }
        });
    }

    /**
     * Setup custom event listeners
     */
    setupCustomEvents() {
        // Listen for tasks rendered event
        document.addEventListener('tasksRendered', (e) => {
            this.handleTasksRendered(e);
        });

        // Listen for task added event
        document.addEventListener('taskAdded', (e) => {
            this.handleTaskAdded(e);
        });
    }

    /**
     * Setup keyboard event listeners
     */
    setupKeyboardEvents() {
        // Global keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            this.handleGlobalKeydown(e);
        });

        // Form keyboard shortcuts
        if (this.titleInput) {
            this.titleInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (this.descriptionInput) {
                        this.descriptionInput.focus();
                    }
                }
            });
        }

        if (this.descriptionInput) {
            this.descriptionInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && e.ctrlKey) {
                    e.preventDefault();
                    this.taskForm.dispatchEvent(new Event('submit'));
                }
            });
        }
    }

    /**
     * Setup window-level event listeners
     */
    setupWindowEvents() {
        // Handle page visibility changes
        document.addEventListener('visibilitychange', () => {
            this.handleVisibilityChange();
        });

        // Handle window beforeunload
        window.addEventListener('beforeunload', (e) => {
            this.handleBeforeUnload(e);
        });

        // Handle window resize
        window.addEventListener('resize', () => {
            this.handleWindowResize();
        });
    }

    /**
     * Handle task form submission
     * @param {Event} e - Form submit event
     */
    handleTaskFormSubmit(e) {
        e.preventDefault();

        const formData = new FormData(this.taskForm);
        const taskData = {
            title: this.titleInput.value.trim(),
            description: this.descriptionInput.value.trim()
        };

        // Basic client-side validation
        if (!taskData.title) {
            this.showFormError('Task title is required');
            this.titleInput.focus();
            return;
        }

        // Create task
        const result = this.taskManager.createTask(taskData);

        if (result.success) {
            // Add task to UI with animation
            this.uiRenderer.addTaskWithAnimation(result.task);
            
            // Reset form
            this.resetForm();
            
            // Show success feedback
            domHelpers.showSuccessFeedback('Task created successfully');
            
            // Focus back to title input
            this.titleInput.focus();
        } else {
            this.showFormError(result.error);
        }
    }

    /**
     * Handle tasks rendered event
     * @param {CustomEvent} e - Tasks rendered event
     */
    handleTasksRendered(e) {
        // Update drag and drop functionality
        if (this.dragDropHandler) {
            this.dragDropHandler.refreshDragAndDrop();
        }

        // Update page title
        this.uiRenderer.updatePageTitle();

        console.log('Tasks rendered:', e.detail);
    }

    /**
     * Handle task added event
     * @param {CustomEvent} e - Task added event
     */
    handleTaskAdded(e) {
        const { taskElement, taskId } = e.detail;
        
        // Make the new task draggable
        if (this.dragDropHandler) {
            this.dragDropHandler.makeTaskDraggable(taskElement);
        }

        console.log('Task added:', taskId);
    }

    /**
     * Handle global keyboard shortcuts
     * @param {KeyboardEvent} e - Keyboard event
     */
    handleGlobalKeydown(e) {
        // Ctrl/Cmd + N: Focus on new task input
        if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
            e.preventDefault();
            this.titleInput.focus();
            return;
        }

        // Escape: Clear form or close modals
        if (e.key === 'Escape') {
            if (this.titleInput === document.activeElement || 
                this.descriptionInput === document.activeElement) {
                this.resetForm();
                this.titleInput.blur();
                this.descriptionInput.blur();
            }
        }

        // Ctrl/Cmd + Enter: Submit form
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            if (this.titleInput.value.trim()) {
                this.taskForm.dispatchEvent(new Event('submit'));
            }
        }
    }

    /**
     * Handle page visibility change
     */
    handleVisibilityChange() {
        if (!document.hidden) {
            // Page became visible - refresh tasks from storage
            this.taskManager.loadTasks();
            this.uiRenderer.renderTasks();
        }
    }

    /**
     * Handle before unload
     * @param {Event} e - Before unload event
     */
    handleBeforeUnload(e) {
        // Save any pending changes
        // Note: Most browsers ignore custom messages now
        const hasUnsavedChanges = this.titleInput.value.trim() || this.descriptionInput.value.trim();
        
        if (hasUnsavedChanges) {
            e.preventDefault();
            e.returnValue = '';
        }
    }

    /**
     * Handle window resize
     */
    handleWindowResize() {
        // Could implement responsive adjustments here
        console.log('Window resized');
    }

    /**
     * Auto-resize textarea based on content
     * @param {HTMLTextAreaElement} textarea - Textarea element
     */
    autoResizeTextarea(textarea) {
        textarea.style.height = 'auto';
        textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
    }

    /**
     * Validate form field
     * @param {HTMLElement} field - Form field to validate
     */
    validateFormField(field) {
        // Remove existing validation feedback
        const existingError = field.parentElement.querySelector('.field-error');
        if (existingError) {
            existingError.remove();
        }

        field.classList.remove('error');

        // Validate based on field type
        if (field === this.titleInput) {
            if (!field.value.trim()) {
                return; // Don't show error on blur for empty title
            }
            
            if (field.value.length > 100) {
                this.showFieldError(field, 'Title must be 100 characters or less');
            }
        } else if (field === this.descriptionInput) {
            if (field.value.length > 500) {
                this.showFieldError(field, 'Description must be 500 characters or less');
            }
        }
    }

    /**
     * Show form error
     * @param {string} message - Error message
     */
    showFormError(message) {
        // Remove existing error
        const existingError = this.taskForm.querySelector('.form-error');
        if (existingError) {
            existingError.remove();
        }

        // Create error element
        const errorElement = domHelpers.createElement('div', {
            className: 'form-error',
            style: 'color: var(--error-color); font-size: 0.9rem; margin-top: 0.5rem;'
        }, message);

        // Add to form
        this.taskForm.appendChild(errorElement);

        // Remove after 5 seconds
        setTimeout(() => {
            if (this.taskForm.contains(errorElement)) {
                this.taskForm.removeChild(errorElement);
            }
        }, 5000);
    }

    /**
     * Show field-specific error
     * @param {HTMLElement} field - Form field
     * @param {string} message - Error message
     */
    showFieldError(field, message) {
        field.classList.add('error');
        
        const errorElement = domHelpers.createElement('div', {
            className: 'field-error',
            style: 'color: var(--error-color); font-size: 0.8rem; margin-top: 0.25rem;'
        }, message);

        field.parentElement.appendChild(errorElement);
    }

    /**
     * Reset form to initial state
     */
    resetForm() {
        this.taskForm.reset();
        
        // Reset textarea height
        if (this.descriptionInput) {
            this.descriptionInput.style.height = 'auto';
        }

        // Remove validation errors
        const errors = this.taskForm.querySelectorAll('.form-error, .field-error');
        errors.forEach(error => error.remove());

        // Remove error classes
        [this.titleInput, this.descriptionInput].forEach(field => {
            if (field) {
                field.classList.remove('error');
            }
        });
    }

    /**
     * Cleanup event listeners
     */
    cleanup() {
        // Remove global event listeners
        document.removeEventListener('keydown', this.handleGlobalKeydown);
        document.removeEventListener('visibilitychange', this.handleVisibilityChange);
        window.removeEventListener('beforeunload', this.handleBeforeUnload);
        window.removeEventListener('resize', this.handleWindowResize);

        console.log('Event handlers cleaned up');
    }
}