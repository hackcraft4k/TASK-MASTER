// State management
let tasks = [];
let currentDate = new Date();
let selectedTaskId = null;
let selectedDay = 0;
let selectedHour = 9;
let selectedColor = 'blue';
let isDarkMode = localStorage.getItem('darkMode') === 'true';

// Load tasks from localStorage
function loadTasks() {
    const savedTasks = localStorage.getItem('weekstack-tasks');
    if (savedTasks) {
        tasks = JSON.parse(savedTasks).map(task => ({
            ...task,
            startTime: new Date(task.startTime),
            endTime: new Date(task.endTime)
        }));
    }
}

// Save tasks to localStorage
function saveTasks() {
    localStorage.setItem('weekstack-tasks', JSON.stringify(tasks));
}

// Dark mode functions
function toggleDarkMode() {
    isDarkMode = !isDarkMode;
    localStorage.setItem('darkMode', isDarkMode);
    
    if (isDarkMode) {
        document.body.classList.add('dark-mode');
        document.getElementById('themeToggle').textContent = '☀️ Light';
    } else {
        document.body.classList.remove('dark-mode');
        document.getElementById('themeToggle').textContent = '🌙 Dark';
    }
}

function initDarkMode() {
    if (isDarkMode) {
        document.body.classList.add('dark-mode');
        document.getElementById('themeToggle').textContent = '☀️ Light';
    } else {
        document.getElementById('themeToggle').textContent = '🌙 Dark';
    }
}

// Helper functions
function formatTime(hour) {
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:00 ${ampm}`;
}

function getWeekRange(date) {
    const start = new Date(date);
    start.setDate(date.getDate() - date.getDay());
    
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    
    const options = { month: 'short', day: 'numeric' };
    return `${start.toLocaleDateString('en-US', options)} - ${end.toLocaleDateString('en-US', { ...options, year: 'numeric' })}`;
}

function getDaysOfWeek(date) {
    const start = new Date(date);
    start.setDate(date.getDate() - date.getDay());
    
    const days = [];
    const today = new Date();
    
    for (let i = 0; i < 7; i++) {
        const day = new Date(start);
        day.setDate(start.getDate() + i);
        
        days.push({
            date: day,
            name: day.toLocaleDateString('en-US', { weekday: 'short' }),
            number: day.getDate(),
            isToday: day.toDateString() === today.toDateString()
        });
    }
    
    return days;
}

// Render functions
function renderTimeSlots() {
    const container = document.getElementById('timeSlots');
    container.innerHTML = '';
    
    for (let hour = 0; hour < 24; hour++) {
        const slot = document.createElement('div');
        slot.className = 'time-slot';
        slot.textContent = formatTime(hour);
        container.appendChild(slot);
    }
}

function renderWeekView() {
    const daysContainer = document.getElementById('daysContainer');
    const days = getDaysOfWeek(currentDate);
    
    // Update week range
    document.getElementById('weekRange').textContent = getWeekRange(currentDate);
    
    daysContainer.innerHTML = '';
    
    days.forEach((day, dayIndex) => {
        const dayColumn = document.createElement('div');
        dayColumn.className = 'day-column';
        
        // Day header
        const header = document.createElement('div');
        header.className = `day-header ${day.isToday ? 'today' : ''}`;
        header.innerHTML = `
            <div class="day-name">${day.name}</div>
            <div class="day-number ${day.isToday ? 'today' : ''}">${day.number}</div>
        `;
        dayColumn.appendChild(header);
        
        // Time slots
        const slots = document.createElement('div');
        slots.className = 'day-slots';
        
        for (let hour = 0; hour < 24; hour++) {
            const cell = document.createElement('div');
            cell.className = 'time-cell';
            cell.dataset.day = dayIndex;
            cell.dataset.hour = hour;
            
            cell.addEventListener('click', () => {
                selectedDay = dayIndex;
                selectedHour = hour;
                openModal();
            });
            
            // Add tasks for this time slot
            const tasksInSlot = tasks.filter(task => {
                const taskDate = new Date(task.startTime);
                return task.day === dayIndex && 
                       taskDate.getHours() === hour &&
                       taskDate.toDateString() === day.date.toDateString();
            });
            
            tasksInSlot.forEach(task => {
                const taskElement = createTaskElement(task);
                cell.appendChild(taskElement);
            });
            
            slots.appendChild(cell);
        }
        
        dayColumn.appendChild(slots);
        daysContainer.appendChild(dayColumn);
    });
}

function createTaskElement(task) {
    const div = document.createElement('div');
    div.className = `task-block ${task.color}`;
    div.dataset.taskId = task.id;
    
    div.innerHTML = `
        <div class="task-title">${task.title}</div>
        ${task.description ? `<div class="task-description">${task.description}</div>` : ''}
    `;
    
    div.addEventListener('click', (e) => {
        e.stopPropagation();
        openTaskDetail(task.id);
    });
    
    return div;
}

// Modal functions
function openModal() {
    document.getElementById('modalOverlay').style.display = 'flex';
    document.getElementById('taskTitle').focus();
    
    // Set default time
    document.getElementById('taskTime').value = selectedHour;
}

function closeModal() {
    document.getElementById('modalOverlay').style.display = 'none';
    document.getElementById('taskForm').reset();
    
    // Reset color selection
    document.querySelectorAll('.color-option').forEach(opt => {
        opt.classList.remove('selected');
    });
    document.querySelector('.color-option.blue').classList.add('selected');
    selectedColor = 'blue';
}

function openTaskDetail(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    selectedTaskId = taskId;
    
    document.getElementById('taskDetailTitle').textContent = task.title;
    document.getElementById('taskDetailDescription').textContent = task.description || 'No description';
    document.getElementById('taskDetailTime').textContent = 
        `${new Date(task.startTime).toLocaleDateString()} at ${formatTime(new Date(task.startTime).getHours())}`;
    
    const colorIndicator = document.getElementById('taskDetailColor');
    colorIndicator.className = `color-indicator ${task.color}`;
    
    document.getElementById('detailModalOverlay').style.display = 'flex';
}

function closeTaskDetail() {
    document.getElementById('detailModalOverlay').style.display = 'none';
    selectedTaskId = null;
}

// Task CRUD operations
function addTask(taskData) {
    const days = getDaysOfWeek(currentDate);
    const selectedDate = days[taskData.day].date;
    
    const startTime = new Date(selectedDate);
    startTime.setHours(taskData.hour, 0, 0, 0);
    
    const endTime = new Date(startTime);
    endTime.setHours(taskData.hour + 1, 0, 0, 0);
    
    const newTask = {
        id: Date.now().toString(),
        title: taskData.title,
        description: taskData.description || '',
        startTime: startTime,
        endTime: endTime,
        color: taskData.color,
        day: taskData.day
    };
    
    tasks.push(newTask);
    saveTasks();
    renderWeekView();
}

function deleteTask(taskId) {
    tasks = tasks.filter(t => t.id !== taskId);
    saveTasks();
    renderWeekView();
    closeTaskDetail();
}

// Navigation functions
function goToPrevWeek() {
    currentDate.setDate(currentDate.getDate() - 7);
    renderWeekView();
}

function goToNextWeek() {
    currentDate.setDate(currentDate.getDate() + 7);
    renderWeekView();
}

function goToToday() {
    currentDate = new Date();
    renderWeekView();
}

// Add specific meeting for March 11th at 7:00 PM
function addMarch11thMeeting() {
    // Create date for March 11th, 2026
    const march11 = new Date(2026, 2, 11, 19, 0, 0); // Month is 0-indexed, so 2 = March
    
    // Find which day of week March 11th is (0 = Sunday, 1 = Monday, etc.)
    const dayOfWeek = march11.getDay();
    
    // Check if we're in the week containing March 11th
    const weekStart = new Date(currentDate);
    weekStart.setDate(currentDate.getDate() - currentDate.getDay());
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    
    // Only add if March 11th is in the current week view
    if (march11 >= weekStart && march11 <= weekEnd) {
        // Check if task already exists to avoid duplicates
        const existingTask = tasks.find(task => {
            const taskDate = new Date(task.startTime);
            return taskDate.toDateString() === march11.toDateString() && 
                   taskDate.getHours() === 19 &&
                   task.title === 'Group Meeting';
        });
        
        if (!existingTask) {
            const newTask = {
                id: 'march11-meeting-' + Date.now(),
                title: ' Meeting',
                description: '7:00 PM meeting on March 11th',
                startTime: new Date(march11),
                endTime: new Date(march11.setHours(20, 0, 0, 0)),
                color: 'purple',
                day: dayOfWeek
            };
            
            tasks.push(newTask);
            saveTasks();
            renderWeekView();
            
            // Show notification
            alert('✓ Added: Group Meeting on March 11th at 7:00 PM');
        } else {
            alert('This meeting already exists in your calendar!');
        }
    } else {
        // Navigate to week containing March 11th
        currentDate = new Date(2026, 2, 11);
        goToToday(); // This will set to current week of March 11th
        addMarch11thMeeting(); // Try again
    }
}

// Initialize app
function init() {
    loadTasks();
    
    // Add the March 11th meeting if it doesn't exist
    const hasMarch11Meeting = tasks.some(task => {
        const taskDate = new Date(task.startTime);
        return taskDate.getMonth() === 2 && // March
               taskDate.getDate() === 11 &&
               taskDate.getFullYear() === 2026 &&
               taskDate.getHours() === 19;
    });
    
    if (!hasMarch11Meeting) {
        // Create date for March 11th, 2026 at 7:00 PM
        const march11 = new Date(2026, 2, 11, 19, 0, 0);
        const dayOfWeek = march11.getDay();
        
        const march11Task = {
            id: 'march11-meeting',
            title: 'Group Meeting',
            description: '7:00 PM meeting on March 11th',
            startTime: new Date(2026, 2, 11, 19, 0, 0),
            endTime: new Date(2026, 2, 11, 20, 0, 0),
            color: 'purple',
            day: dayOfWeek
        };
        
        tasks.push(march11Task);
        saveTasks();
    }
    
    renderTimeSlots();
    renderWeekView();
    initDarkMode();
}

// Event Listeners
document.addEventListener('DOMContentLoaded', init);

// Navigation buttons
document.getElementById('prevWeekBtn').addEventListener('click', goToPrevWeek);
document.getElementById('nextWeekBtn').addEventListener('click', goToNextWeek);
document.getElementById('todayBtn').addEventListener('click', goToToday);

// Theme toggle button
document.getElementById('themeToggle').addEventListener('click', toggleDarkMode);

// Add March 11th meeting button
document.getElementById('addMarch11Btn').addEventListener('click', addMarch11thMeeting);

// Add task button
document.getElementById('addTaskBtn').addEventListener('click', () => {
    selectedDay = new Date().getDay();
    selectedHour = new Date().getHours();
    openModal();
});

// Modal close buttons
document.getElementById('closeModalBtn').addEventListener('click', closeModal);
document.getElementById('cancelModalBtn').addEventListener('click', closeModal);
document.getElementById('closeDetailModalBtn').addEventListener('click', closeTaskDetail);
document.getElementById('closeDetailBtn').addEventListener('click', closeTaskDetail);

// Modal overlay click to close
document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('modalOverlay')) {
        closeModal();
    }
});

document.getElementById('detailModalOverlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('detailModalOverlay')) {
        closeTaskDetail();
    }
});

// Color picker
document.querySelectorAll('.color-option').forEach(option => {
    option.addEventListener('click', () => {
        document.querySelectorAll('.color-option').forEach(opt => {
            opt.classList.remove('selected');
        });
        option.classList.add('selected');
        selectedColor = option.dataset.color;
    });
});

// Task form submit
document.getElementById('taskForm').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const title = document.getElementById('taskTitle').value;
    const description = document.getElementById('taskDescription').value;
    const hour = parseInt(document.getElementById('taskTime').value);
    
    addTask({
        title,
        description,
        day: selectedDay,
        hour,
        color: selectedColor
    });
    
    closeModal();
});

// Delete task
document.getElementById('deleteTaskBtn').addEventListener('click', () => {
    if (selectedTaskId) {
        deleteTask(selectedTaskId);
    }
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeModal();
        closeTaskDetail();
    }
    
    // Ctrl/Cmd + N for new task
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        selectedDay = new Date().getDay();
        selectedHour = new Date().getHours();
        openModal();
    }
    
    // Ctrl/Cmd + D for dark mode toggle
    if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
        e.preventDefault();
        toggleDarkMode();
    }
});