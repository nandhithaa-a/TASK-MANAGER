document.addEventListener('DOMContentLoaded', () => {
    const API_BASE_URL = 'http://127.0.0.1:8000';
    
    // Task Input Elements
    const newTaskInput = document.getElementById('newTaskInput');
    const newTaskDateInput = document.getElementById('newTaskDate');
    const addTaskButton = document.getElementById('addTaskButton');
    const taskList = document.getElementById('taskList');
    
    // Navigation/Filter Elements
    const mainFiltersContainer = document.getElementById('mainFilters');
    const calendarDateInput = document.getElementById('calendarDate'); // New Calendar Input
    const mainTitle = document.getElementById('mainTitle');

    let allTasks = [];
    // Tracks active filter: { type: 'status'/'date', value: 'all'/'today'/DateString }
    let currentFilter = { type: 'status', value: 'all' }; 

    // UTILITY FUNCTIONS (Dates)

    function getTodayDateString() {
        const today = new Date();
        return today.toISOString().split('T')[0]; // YYYY-MM-DD
    }
    
    function isSameDay(dateString1, dateString2) {
        if (!dateString1 || !dateString2) return false;
        return dateString1 === dateString2;
    }

    function isFutureDate(dateString) {
        if (!dateString) return false;
        const taskDate = new Date(dateString);
        const today = new Date(getTodayDateString());
        taskDate.setHours(0,0,0,0);
        today.setHours(0,0,0,0);
        return taskDate.getTime() > today.getTime();
    }


    // 1. DATA FETCHING, RENDERING, AND FILTERING LOGIC

    async function fetchAllTasks() {
        try {
            const response = await fetch(`${API_BASE_URL}/tasks`);
            if (!response.ok) throw new Error('Failed to fetch tasks from API.');
            
            allTasks = await response.json();
            
            // Sort tasks: incomplete first
            allTasks.sort((a, b) => {
                if (a.completed !== b.completed) return a.completed ? 1 : -1;
                return a.id - b.id;
            });

        } catch (error) {
            console.error('Error fetching data:', error);
            taskList.innerHTML = `<div style="color: #e74c3c; padding: 20px;">
                Error: Could not connect to the backend API. Please ensure the FastAPI server is running.
            </div>`;
        }
    }

    function renderTasks(filter) {
        let tasksToRender = [];
        const todayString = getTodayDateString();

        if (filter.type === 'status') {
            if (filter.value === 'all') {
                tasksToRender = allTasks;
            } else if (filter.value === 'completed') {
                tasksToRender = allTasks.filter(task => task.completed);
            } else if (filter.value === 'today') {
                // Incomplete tasks due today
                tasksToRender = allTasks.filter(task => 
                    !task.completed && isSameDay(task.due_date, todayString)
                );
            } else if (filter.value === 'upcoming') {
                // Incomplete tasks due in the future
                tasksToRender = allTasks.filter(task => 
                    !task.completed && isFutureDate(task.due_date)
                );
            }
        } else if (filter.type === 'date') {
            const targetDate = filter.value; // The date string from the calendar input
            tasksToRender = allTasks.filter(task => isSameDay(task.due_date, targetDate));
        }

        taskList.innerHTML = ''; 
        if (tasksToRender.length === 0) {
            taskList.innerHTML = `<div class="no-tasks" style="color: var(--secondary-text); padding: 20px;">
                No tasks found in this view.
            </div>`;
            return;
        }

        tasksToRender.forEach(task => {
            taskList.appendChild(createTaskElement(task));
        });
    }
    
    function createTaskElement(task) {
        const taskItem = document.createElement('div');
        taskItem.classList.add('task-item');
        if (task.completed) taskItem.classList.add('completed');
        taskItem.dataset.id = task.id; 

        const dateHtml = task.due_date 
            ? `<span class="task-date">${task.due_date}</span>` 
            : '';

        taskItem.innerHTML = `
            <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
            <span class="task-text">${task.text}</span>
            ${dateHtml} 
            <button class="delete-task-btn">&times;</button>
        `;
        return taskItem;
    }


    // 2. EVENT HANDLERS (CRUD)

    // Task Creation (POST)
    addTaskButton.addEventListener('click', async () => {
        const text = newTaskInput.value.trim();
        const dueDate = newTaskDateInput.value || null;
        
        if (!text) return;

        try {
            const response = await fetch(`${API_BASE_URL}/tasks`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: text, due_date: dueDate }) 
            });

            if (response.ok) {
                const newTask = await response.json(); 
                
                // Add to array and re-render
                allTasks.unshift(newTask); 
                renderTasks(currentFilter);

                newTaskInput.value = ''; 
                newTaskDateInput.value = '';
            } else {
                console.error("Failed to add task:", await response.text());
                alert("Failed to add task.");
            }
        } catch (error) {
            console.error('Network error during task creation:', error);
            alert("Could not connect to the server to add task.");
        }
    });

    // Event Delegation for Toggle (PUT) and Delete (DELETE)
    taskList.addEventListener('click', async (event) => {
        const taskItem = event.target.closest('.task-item');
        if (!taskItem) return;

        const taskId = parseInt(taskItem.dataset.id);

        if (event.target.classList.contains('task-checkbox')) {
            const newCompletedStatus = event.target.checked;
            
            const response = await fetch(`${API_BASE_URL}/tasks/${taskId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ completed: newCompletedStatus }) 
            });

            if (response.ok) {
                // Update global array and re-render
                const taskIndex = allTasks.findIndex(t => t.id === taskId);
                if (taskIndex !== -1) allTasks[taskIndex].completed = newCompletedStatus;
                renderTasks(currentFilter);
            } else {
                event.target.checked = !newCompletedStatus; 
                alert("Failed to update task status on server.");
            }
        } 
        
        else if (event.target.classList.contains('delete-task-btn')) {
            if (!confirm("Are you sure you want to delete this task?")) return;

            const response = await fetch(`${API_BASE_URL}/tasks/${taskId}`, { method: 'DELETE' });

            if (response.status === 204) { 
                // Update global array and re-render
                allTasks = allTasks.filter(t => t.id !== taskId);
                renderTasks(currentFilter);
            } else {
                alert("Failed to delete task.");
            }
        }
    });

    // 3. NAVIGATION AND CALENDAR FILTERING

    // Handles clicks on Main Status/Date filters
    mainFiltersContainer.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            
            // UI update for active link
            document.querySelectorAll('.nav-menu li').forEach(li => li.classList.remove('active'));
            link.closest('li').classList.add('active');
            
            // Reset calendar filter when clicking status filter
            calendarDateInput.value = ''; 

            const filterValue = link.id.replace('filter', '').toLowerCase();
            
            currentFilter = { type: 'status', value: filterValue };
            
            let titleText = link.textContent.trim();
            mainTitle.textContent = titleText;
            renderTasks(currentFilter);
        });
    });

    // Handles the Calendar Date Picker Filter
    calendarDateInput.addEventListener('change', (e) => {
        const selectedDate = e.target.value;
        
        // Remove active class from status filters
        document.querySelectorAll('.nav-menu li').forEach(li => li.classList.remove('active'));

        if (selectedDate) {
            currentFilter = { type: 'date', value: selectedDate };
            mainTitle.textContent = `Tasks for ${selectedDate}`;
        } else {
            // If date is cleared, revert to All Tasks
            currentFilter = { type: 'status', value: 'all' };
            mainTitle.textContent = `All Tasks`;
            document.getElementById('filterAll').closest('li').classList.add('active');
        }
        renderTasks(currentFilter);
    });

    // 4. INITIALIZATION

    async function initializeApp() {
        await fetchAllTasks(); 
        renderTasks(currentFilter); 
    }
    
    initializeApp();
});