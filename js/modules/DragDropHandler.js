// DragDropHandler.js
// Manages drag-and-drop functionality for task cards with visual feedback and accessibility considerations
import { domHelpers } from '../utils/domHelpers.js';

export class DragDropHandler {
    constructor(taskManager, uiRenderer) {
        this.taskManager = taskManager;
        this.uiRenderer = uiRenderer;
        this.draggedElement = null;
        this.draggedTaskId = null;
        this.originalContainer = null;
        
        // Bind methods to maintain context
        this.handleDragStart = this.handleDragStart.bind(this);
        this.handleDragEnd = this.handleDragEnd.bind(this);
        this.handleDragOver = this.handleDragOver.bind(this);
        this.handleDragEnter = this.handleDragEnter.bind(this);
        this.handleDragLeave = this.handleDragLeave.bind(this);
        this.handleDrop = this.handleDrop.bind(this);
        
        this.initializeDragAndDrop();
    }

    /**
     * Initialize drag and drop event listeners
     */
    initializeDragAndDrop() {
        // Add event listeners to task containers
        const taskContainers = domHelpers.queryAll('.tasks-container');
        
        taskContainers.forEach(container => {
            // Prevent default drag behaviors
            container.addEventListener('dragover', this.handleDragOver);
            container.addEventListener('dragenter', this.handleDragEnter);
            container.addEventListener('dragleave', this.handleDragLeave);
            container.addEventListener('drop', this.handleDrop);
        });
    }

    /**
     * Make a task card draggable
     * @param {HTMLElement} taskElement - Task card element
     */
    makeTaskDraggable(taskElement) {
        taskElement.draggable = true;
        taskElement.addEventListener('dragstart', this.handleDragStart);
        taskElement.addEventListener('dragend', this.handleDragEnd);
        
        // Add visual feedback on hover
        taskElement.addEventListener('mouseenter', () => {
            if (!this.draggedElement) {
                taskElement.style.cursor = 'grab';
            }
        });
        
        taskElement.addEventListener('mouseleave', () => {
            taskElement.style.cursor = 'default';
        });
    }

    /**
     * Handle drag start event
     * @param {DragEvent} e - Drag event
     */
    handleDragStart(e) {
        this.draggedElement = e.target.closest('.task-card');
        this.draggedTaskId = this.draggedElement.dataset.taskId;
        this.originalContainer = this.draggedElement.parentElement;
        
        // Add dragging class for visual feedback
        domHelpers.addClass(this.draggedElement, 'dragging');
        
        // Set drag data
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/html', this.draggedElement.outerHTML);
        e.dataTransfer.setData('text/plain', this.draggedTaskId);
        
        // Add global dragging state
        document.body.classList.add('dragging-active');
        
        console.log('Drag started for task:', this.draggedTaskId);
    }

    /**
     * Handle drag end event
     * @param {DragEvent} e - Drag event
     */
    handleDragEnd(e) {
        // Remove dragging visual feedback
        if (this.draggedElement) {
            domHelpers.removeClass(this.draggedElement, 'dragging');
        }
        
        // Remove global dragging state
        document.body.classList.remove('dragging-active');
        
        // Clean up drag over states
        const containers = domHelpers.queryAll('.tasks-container');
        containers.forEach(container => {
            domHelpers.removeClass(container, 'drag-over');
        });
        
        // Reset drag state
        this.draggedElement = null;
        this.draggedTaskId = null;
        this.originalContainer = null;
        
        console.log('Drag ended');
    }

    /**
     * Handle drag over event (required to allow drop)
     * @param {DragEvent} e - Drag event
     */
    handleDragOver(e) {
        // Prevent default to allow drop
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    }

    /**
     * Handle drag enter event
     * @param {DragEvent} e - Drag event
     */
    handleDragEnter(e) {
        e.preventDefault();
        
        const container = e.target.closest('.tasks-container');
        if (container && this.draggedElement) {
            domHelpers.addClass(container, 'drag-over');
        }
    }

    /**
     * Handle drag leave event
     * @param {DragEvent} e - Drag event
     */
    handleDragLeave(e) {
        // Only remove drag-over if we're actually leaving the container
        const container = e.target.closest('.tasks-container');
        const relatedTarget = e.relatedTarget;
        
        if (container && (!relatedTarget || !container.contains(relatedTarget))) {
            domHelpers.removeClass(container, 'drag-over');
        }
    }

    /**
     * Handle drop event
     * @param {DragEvent} e - Drag event
     */
    handleDrop(e) {
        e.preventDefault();
        
        const targetContainer = e.target.closest('.tasks-container');
        if (!targetContainer || !this.draggedTaskId) {
            return;
        }
        
        // Remove drag over visual feedback
        domHelpers.removeClass(targetContainer, 'drag-over');
        
        // Get the new status from the target container
        const newStatus = targetContainer.dataset.status;
        
        // Don't do anything if dropped in the same container
        if (targetContainer === this.originalContainer) {
            console.log('Task dropped in same container, no update needed');
            return;
        }
        
        console.log(`Dropping task ${this.draggedTaskId} into ${newStatus} container`);
        
        // Update task status
        const result = this.taskManager.updateTaskStatus(this.draggedTaskId, newStatus);
        
        if (result.success) {
            // Re-render the UI to reflect the change
            this.uiRenderer.renderTasks();
            
            // Show success feedback
            const statusNames = {
                todo: 'To Do',
                inprogress: 'In Progress',
                done: 'Done'
            };
            
            domHelpers.showSuccessFeedback(
                `Task moved to ${statusNames[newStatus]} column`
            );
            
            console.log('Task status updated successfully');
        } else {
            console.error('Failed to update task status:', result.error);
            
            // Show error feedback (you could implement this)
            alert('Failed to move task: ' + result.error);
        }
    }

    /**
     * Remove drag and drop functionality from a task
     * @param {HTMLElement} taskElement - Task card element
     */
    removeTaskDragability(taskElement) {
        taskElement.draggable = false;
        taskElement.removeEventListener('dragstart', this.handleDragStart);
        taskElement.removeEventListener('dragend', this.handleDragEnd);
    }

    /**
     * Update drag and drop after UI changes
     */
    refreshDragAndDrop() {
        // Re-initialize drag and drop for all current task elements
        const taskElements = domHelpers.queryAll('.task-card');
        
        taskElements.forEach(taskElement => {
            // Remove existing listeners to prevent duplicates
            this.removeTaskDragability(taskElement);
            
            // Re-add drag and drop
            this.makeTaskDraggable(taskElement);
        });
    }

    /**
     * Check if drag and drop is supported
     * @returns {boolean} Support status
     */
    isDragDropSupported() {
        return 'draggable' in document.createElement('div');
    }

    /**
     * Disable drag and drop (for mobile or accessibility)
     */
    disableDragAndDrop() {
        const taskElements = domHelpers.queryAll('.task-card');
        
        taskElements.forEach(taskElement => {
            this.removeTaskDragability(taskElement);
        });
        
        console.log('Drag and drop disabled');
    }

    /**
     * Enable drag and drop
     */
    enableDragAndDrop() {
        if (!this.isDragDropSupported()) {
            console.warn('Drag and drop not supported on this device');
            return;
        }
        
        this.refreshDragAndDrop();
        console.log('Drag and drop enabled');
    }
}