// TaskManager.js
// Manages task creation, updates, deletion, and retrieval with validation and statistics
import { utils } from '../utils/utils.js';

export class TaskManager {
    constructor(storageManager) {
        this.storageManager = storageManager;
        this.tasks = [];
        this.taskStatuses = ['todo', 'inprogress', 'done'];
        
        // Load existing tasks
        this.loadTasks();
    }

    /**
     * Load tasks from storage
     */
    loadTasks() {
        this.tasks = this.storageManager.loadTasks();
    }

    /**
     * Get all tasks
     * @returns {Array} Array of all tasks
     */
    getAllTasks() {
        return [...this.tasks];
    }

    /**
     * Get tasks by status
     * @param {string} status - Task status to filter by
     * @returns {Array} Filtered tasks
     */
    getTasksByStatus(status) {
        return this.tasks.filter(task => task.status === status);
    }

    /**
     * Create a new task
     * @param {Object} taskData - Task data
     * @returns {Object} Result object with success status and task/error
     */
    createTask(taskData) {
        // Validate task data
        const validation = utils.validateTask(taskData);
        if (!validation.isValid) {
            return {
                success: false,
                error: validation.errors.join(', ')
            };
        }

        // Create task object
        const task = {
            id: utils.generateId(),
            title: utils.sanitizeHtml(taskData.title.trim()),
            description: taskData.description ? utils.sanitizeHtml(taskData.description.trim()) : '',
            status: 'todo',
            createdAt: new Date(),
            updatedAt: new Date()
        };

        // Add to tasks array
        this.tasks.push(task);
        
        // Save to storage
        this.saveTasks();

        return {
            success: true,
            task: { ...task }
        };
    }

    /**
     * Update task status
     * @param {string} taskId - Task ID
     * @param {string} newStatus - New status
     * @returns {Object} Result object with success status
     */
    updateTaskStatus(taskId, newStatus) {
        // Validate status
        if (!this.taskStatuses.includes(newStatus)) {
            return {
                success: false,
                error: 'Invalid task status'
            };
        }

        // Find task
        const taskIndex = this.tasks.findIndex(task => task.id === taskId);
        if (taskIndex === -1) {
            return {
                success: false,
                error: 'Task not found'
            };
        }

        // Update task
        const oldStatus = this.tasks[taskIndex].status;
        this.tasks[taskIndex].status = newStatus;
        this.tasks[taskIndex].updatedAt = new Date();

        // Save to storage
        this.saveTasks();

        return {
            success: true,
            task: { ...this.tasks[taskIndex] },
            oldStatus,
            newStatus
        };
    }

    /**
     * Delete a task
     * @param {string} taskId - Task ID
     * @returns {Object} Result object with success status
     */
    deleteTask(taskId) {
        const taskIndex = this.tasks.findIndex(task => task.id === taskId);
        
        if (taskIndex === -1) {
            return {
                success: false,
                error: 'Task not found'
            };
        }

        // Get task data before deletion
        const deletedTask = { ...this.tasks[taskIndex] };

        // Remove task
        this.tasks.splice(taskIndex, 1);
        
        // Save to storage
        this.saveTasks();

        return {
            success: true,
            deletedTask
        };
    }

    /**
     * Update task details
     * @param {string} taskId - Task ID
     * @param {Object} updateData - Data to update
     * @returns {Object} Result object with success status
     */
    updateTask(taskId, updateData) {
        const taskIndex = this.tasks.findIndex(task => task.id === taskId);
        
        if (taskIndex === -1) {
            return {
                success: false,
                error: 'Task not found'
            };
        }

        // Validate update data
        const validation = utils.validateTask({
            title: updateData.title || this.tasks[taskIndex].title,
            description: updateData.description || this.tasks[taskIndex].description
        });

        if (!validation.isValid) {
            return {
                success: false,
                error: validation.errors.join(', ')
            };
        }

        // Update task
        if (updateData.title !== undefined) {
            this.tasks[taskIndex].title = utils.sanitizeHtml(updateData.title.trim());
        }
        
        if (updateData.description !== undefined) {
            this.tasks[taskIndex].description = utils.sanitizeHtml(updateData.description.trim());
        }
        
        this.tasks[taskIndex].updatedAt = new Date();

        // Save to storage
        this.saveTasks();

        return {
            success: true,
            task: { ...this.tasks[taskIndex] }
        };
    }

    /**
     * Get task statistics
     * @returns {Object} Task statistics
     */
    getStatistics() {
        const stats = {
            total: this.tasks.length,
            todo: 0,
            inprogress: 0,
            done: 0
        };

        this.tasks.forEach(task => {
            if (stats.hasOwnProperty(task.status)) {
                stats[task.status]++;
            }
        });

        // Calculate percentages
        stats.todoPercentage = stats.total > 0 ? Math.round((stats.todo / stats.total) * 100) : 0;
        stats.inprogressPercentage = stats.total > 0 ? Math.round((stats.inprogress / stats.total) * 100) : 0;
        stats.donePercentage = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;

        return stats;
    }

    /**
     * Search tasks
     * @param {string} query - Search query
     * @returns {Array} Matching tasks
     */
    searchTasks(query) {
        if (!query || query.trim().length === 0) {
            return this.getAllTasks();
        }

        const searchTerm = query.toLowerCase().trim();
        
        return this.tasks.filter(task => {
            return (
                task.title.toLowerCase().includes(searchTerm) ||
                task.description.toLowerCase().includes(searchTerm)
            );
        });
    }

    /**
     * Clear all tasks
     * @returns {Object} Result object with success status
     */
    clearAllTasks() {
        const deletedCount = this.tasks.length;
        this.tasks = [];
        this.saveTasks();

        return {
            success: true,
            deletedCount
        };
    }

    /**
     * Save tasks to storage
     */
    saveTasks() {
        this.storageManager.saveTasks(this.tasks);
    }

    /**
     * Get task by ID
     * @param {string} taskId - Task ID
     * @returns {Object|null} Task object or null if not found
     */
    getTaskById(taskId) {
        const task = this.tasks.find(task => task.id === taskId);
        return task ? { ...task } : null;
    }
}