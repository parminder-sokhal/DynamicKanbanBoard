// StorageManager.js
// Manages saving and loading tasks to/from localStorage with error handling and data migration
export class StorageManager {
    constructor() {
        this.storageKey = 'kanban_tasks';
        this.isStorageAvailable = this.checkStorageAvailability();
    }

    /**
     * Check if localStorage is available
     * @returns {boolean} Storage availability
     */
    checkStorageAvailability() {
        try {
            const test = 'storage_test';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch (e) {
            console.warn('localStorage is not available:', e);
            return false;
        }
    }

    /**
     * Save tasks to localStorage
     * @param {Array} tasks - Array of task objects
     */
    saveTasks(tasks) {
        if (!this.isStorageAvailable) {
            console.warn('Cannot save tasks: localStorage not available');
            return;
        }

        try {
            const dataToStore = {
                tasks,
                timestamp: Date.now(),
                version: '1.0'
            };
            
            localStorage.setItem(this.storageKey, JSON.stringify(dataToStore));
        } catch (error) {
            console.error('Failed to save tasks to localStorage:', error);
            
            // If storage is full, try to clear and save again
            if (error.name === 'QuotaExceededError') {
                this.clearTasks();
                try {
                    localStorage.setItem(this.storageKey, JSON.stringify({ tasks, timestamp: Date.now() }));
                } catch (retryError) {
                    console.error('Failed to save tasks even after clearing:', retryError);
                }
            }
        }
    }

    /**
     * Load tasks from localStorage
     * @returns {Array} Array of task objects
     */
    loadTasks() {
        if (!this.isStorageAvailable) {
            console.warn('Cannot load tasks: localStorage not available');
            return [];
        }

        try {
            const storedData = localStorage.getItem(this.storageKey);
            
            if (!storedData) {
                return [];
            }

            const parsedData = JSON.parse(storedData);
            
            // Handle legacy data format
            if (Array.isArray(parsedData)) {
                return this.migrateTaskData(parsedData);
            }
            
            // Handle current data format
            if (parsedData.tasks && Array.isArray(parsedData.tasks)) {
                return this.validateTaskData(parsedData.tasks);
            }
            
            return [];
        } catch (error) {
            console.error('Failed to load tasks from localStorage:', error);
            
            // If data is corrupted, clear it and return empty array
            this.clearTasks();
            return [];
        }
    }

    /**
     * Validate task data structure
     * @param {Array} tasks - Tasks to validate
     * @returns {Array} Validated tasks
     */
    validateTaskData(tasks) {
        return tasks.filter(task => {
            return (
                task &&
                typeof task.id === 'string' &&
                typeof task.title === 'string' &&
                typeof task.status === 'string' &&
                ['todo', 'inprogress', 'done'].includes(task.status) &&
                task.createdAt
            );
        }).map(task => ({
            ...task,
            createdAt: new Date(task.createdAt),
            description: task.description || ''
        }));
    }

    /**
     * Migrate legacy task data format
     * @param {Array} legacyTasks - Legacy format tasks
     * @returns {Array} Migrated tasks
     */
    migrateTaskData(legacyTasks) {
        console.log('Migrating legacy task data...');
        
        const migratedTasks = legacyTasks.map(task => ({
            ...task,
            id: task.id || `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            createdAt: task.createdAt ? new Date(task.createdAt) : new Date(),
            status: task.status || 'todo',
            description: task.description || ''
        }));
        
        // Save migrated data in new format
        this.saveTasks(migratedTasks);
        
        return migratedTasks;
    }

    /**
     * Clear all tasks from localStorage
     */
    clearTasks() {
        if (!this.isStorageAvailable) {
            console.warn('Cannot clear tasks: localStorage not available');
            return;
        }

        try {
            localStorage.removeItem(this.storageKey);
        } catch (error) {
            console.error('Failed to clear tasks from localStorage:', error);
        }
    }

    /**
     * Get storage usage information
     * @returns {Object} Storage usage stats
     */
    getStorageInfo() {
        if (!this.isStorageAvailable) {
            return { available: false };
        }

        try {
            const data = localStorage.getItem(this.storageKey);
            const usage = data ? new Blob([data]).size : 0;
            
            return {
                available: true,
                usage: usage,
                usageFormatted: this.formatBytes(usage)
            };
        } catch (error) {
            return { available: false, error: error.message };
        }
    }

    /**
     * Format bytes to human readable string
     * @param {number} bytes - Bytes to format
     * @returns {string} Formatted string
     */
    formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    /**
     * Export tasks data
     * @returns {string} JSON string of tasks data
     */
    exportTasks() {
        const tasks = this.loadTasks();
        return JSON.stringify({
            tasks,
            exportDate: new Date().toISOString(),
            version: '1.0'
        }, null, 2);
    }

    /**
     * Import tasks data
     * @param {string} jsonData - JSON string of tasks data
     * @returns {boolean} Success status
     */
    importTasks(jsonData) {
        try {
            const data = JSON.parse(jsonData);
            
            if (data.tasks && Array.isArray(data.tasks)) {
                const validatedTasks = this.validateTaskData(data.tasks);
                this.saveTasks(validatedTasks);
                return true;
            }
            
            return false;
        } catch (error) {
            console.error('Failed to import tasks:', error);
            return false;
        }
    }
}