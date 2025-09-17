// UIRenderer.js
// Manages rendering tasks to the UI, including animations and statistics display


import { domHelpers } from '../utils/domHelpers.js';
import { utils } from '../utils/utils.js';

export class UIRenderer {
    constructor(taskManager) {
        this.taskManager = taskManager;
        this.taskContainers = {
            todo: domHelpers.query('#todo-tasks'),
            inprogress: domHelpers.query('#inprogress-tasks'),
            done: domHelpers.query('#done-tasks')
        };
        this.taskCounts = {
            todo: domHelpers.query('#todo-count'),
            inprogress: domHelpers.query('#inprogress-count'),
            done: domHelpers.query('#done-count')
        };
    }

    /**
     * Render all tasks to the UI
     */
    renderTasks() {
        // Clear all containers
        Object.values(this.taskContainers).forEach(container => {
            container.innerHTML = '';
        });

        // Get tasks by status
        const tasksByStatus = {
            todo: this.taskManager.getTasksByStatus('todo'),
            inprogress: this.taskManager.getTasksByStatus('inprogress'),
            done: this.taskManager.getTasksByStatus('done')
        };

        // Render tasks for each status
        Object.entries(tasksByStatus).forEach(([status, tasks]) => {
            this.renderTasksInContainer(status, tasks);
        });

        // Update task counts
        this.updateTaskCounts();

        // Notify that tasks have been rendered (for drag and drop)
        this.dispatchRenderCompleteEvent();
    }

    /**
     * Render tasks in a specific container
     * @param {string} status - Task status
     * @param {Array} tasks - Array of tasks
     */
    renderTasksInContainer(status, tasks) {
        const container = this.taskContainers[status];
        
        if (!container) {
            console.error(`Container for status "${status}" not found`);
            return;
        }

        if (tasks.length === 0) {
            this.renderEmptyState(container, status);
            return;
        }

        // Sort tasks by creation date (newest first)
        const sortedTasks = tasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        // Render each task
        sortedTasks.forEach(task => {
            const taskElement = this.createTaskElement(task);
            container.appendChild(taskElement);
        });
    }

    /**
     * Create a task card element
     * @param {Object} task - Task object
     * @returns {HTMLElement} Task card element
     */
    createTaskElement(task) {
        const taskCard = domHelpers.createElement('div', {
            className: 'task-card',
            dataset: { taskId: task.id }
        });

        // Task header with title and delete button
        const taskHeader = domHelpers.createElement('div', { className: 'task-header' });
        
        const taskTitle = domHelpers.createElement('h4', { className: 'task-title' }, task.title);
        
        const deleteBtn = domHelpers.createElement('button', {
            className: 'delete-btn',
            title: 'Delete task'
        }, '×');
        
        taskHeader.appendChild(taskTitle);
        taskHeader.appendChild(deleteBtn);

        // Task description (if exists)
        let taskDescription = null;
        if (task.description && task.description.trim()) {
            taskDescription = domHelpers.createElement('p', {
                className: 'task-description'
            }, task.description);
        }

        // Task footer with date
        const taskFooter = domHelpers.createElement('div', { className: 'task-footer' });
        const taskDate = domHelpers.createElement('span', {
            className: 'task-date'
        }, utils.formatDate(task.createdAt));
        
        taskFooter.appendChild(taskDate);

        // Assemble task card
        taskCard.appendChild(taskHeader);
        if (taskDescription) {
            taskCard.appendChild(taskDescription);
        }
        taskCard.appendChild(taskFooter);

        // Add event listener for delete button
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent drag behavior
            this.handleDeleteTask(task.id);
        });

        return taskCard;
    }

    /**
     * Render empty state for a container
     * @param {HTMLElement} container - Task container
     * @param {string} status - Container status
     */
    renderEmptyState(container, status) {
        const emptyMessages = {
            todo: 'No tasks yet. Add one above!',
            inprogress: 'No tasks in progress',
            done: 'No completed tasks'
        };

        const emptyState = domHelpers.createElement('div', {
            className: 'empty-state'
        }, emptyMessages[status] || 'No tasks');

        container.appendChild(emptyState);
    }

    /**
     * Update task count badges
     */
    updateTaskCounts() {
        const stats = this.taskManager.getStatistics();
        
        Object.entries(this.taskCounts).forEach(([status, countElement]) => {
            if (countElement) {
                countElement.textContent = stats[status] || 0;
            }
        });
    }

    /**
     * Add a new task with animation
     * @param {Object} task - Task object
     */
    addTaskWithAnimation(task) {
        const container = this.taskContainers[task.status];
        if (!container) return;

        // Remove empty state if exists
        const emptyState = container.querySelector('.empty-state');
        if (emptyState) {
            emptyState.remove();
        }

        // Create and add task element
        const taskElement = this.createTaskElement(task);
        
        // Add to the beginning of the container (newest first)
        if (container.firstChild) {
            container.insertBefore(taskElement, container.firstChild);
        } else {
            container.appendChild(taskElement);
        }

        // Animate the new task
        domHelpers.animateIn(taskElement);

        // Update task counts
        this.updateTaskCounts();

        // Notify that a new task was rendered
        this.dispatchTaskAddedEvent(taskElement);
    }

    /**
     * Remove a task with animation
     * @param {string} taskId - Task ID
     */
    removeTaskWithAnimation(taskId) {
        const taskElement = domHelpers.query(`[data-task-id="${taskId}"]`);
        
        if (taskElement) {
            // Add exit animation class
            taskElement.style.transition = 'all 0.3s ease-out';
            taskElement.style.opacity = '0';
            taskElement.style.transform = 'translateX(-20px)';
            
            // Remove from DOM after animation
            setTimeout(() => {
                if (taskElement.parentElement) {
                    taskElement.parentElement.removeChild(taskElement);
                    
                    // Re-render to handle empty states and counts
                    this.renderTasks();
                }
            }, 300);
        }
    }

    /**
     * Handle task deletion
     * @param {string} taskId - Task ID to delete
     */
    handleDeleteTask(taskId) {
        // Confirm deletion
        const task = this.taskManager.getTaskById(taskId);
        if (!task) return;

        const confirmDelete = confirm(`Are you sure you want to delete "${task.title}"?`);
        if (!confirmDelete) return;

        // Delete task
        const result = this.taskManager.deleteTask(taskId);
        
        if (result.success) {
            this.removeTaskWithAnimation(taskId);
            domHelpers.showSuccessFeedback('Task deleted successfully');
        } else {
            alert('Failed to delete task: ' + result.error);
        }
    }

    /**
     * Clear all tasks from UI
     */
    clearAllTasks() {
        Object.values(this.taskContainers).forEach(container => {
            container.innerHTML = '';
        });
        
        this.renderTasks();
    }

    /**
     * Dispatch custom event when rendering is complete
     */
    dispatchRenderCompleteEvent() {
        const event = new CustomEvent('tasksRendered', {
            detail: {
                timestamp: Date.now(),
                taskCounts: this.taskManager.getStatistics()
            }
        });
        
        document.dispatchEvent(event);
    }

    /**
     * Dispatch custom event when a task is added
     * @param {HTMLElement} taskElement - Added task element
     */
    dispatchTaskAddedEvent(taskElement) {
        const event = new CustomEvent('taskAdded', {
            detail: {
                taskElement,
                taskId: taskElement.dataset.taskId
            }
        });
        
        document.dispatchEvent(event);
    }

    /**
     * Get statistics display
     * @returns {string} Formatted statistics
     */
    getStatisticsDisplay() {
        const stats = this.taskManager.getStatistics();
        
        return `Total: ${stats.total} | To Do: ${stats.todo} | In Progress: ${stats.inprogress} | Done: ${stats.done}`;
    }

    /**
     * Show loading state
     */
    showLoading() {
        document.body.classList.add('loading');
    }

    /**
     * Hide loading state
     */
    hideLoading() {
        document.body.classList.remove('loading');
    }

    /**
     * Update page title with task counts
     */
    updatePageTitle() {
        const stats = this.taskManager.getStatistics();
        const pendingTasks = stats.todo + stats.inprogress;
        
        if (pendingTasks > 0) {
            document.title = `(${pendingTasks}) Dynamic Kanban Board`;
        } else {
            document.title = 'Dynamic Kanban Board';
        }
    }
}