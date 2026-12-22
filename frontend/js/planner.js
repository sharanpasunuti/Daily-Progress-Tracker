
const token = localStorage.getItem('token');

if (!token) {
    window.location.href = 'login.html';
}

const plannerForm = document.getElementById('plannerForm');
const scheduleList = document.getElementById('scheduleList');
const message = document.getElementById('message');

const dateInput = document.getElementById('date');
const selectedDate = document.getElementById('selectedDate');

const taskInput = document.getElementById('task');
const submitBtn = document.getElementById('submitBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');

let editingScheduleId = null;

const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
};

// Send the user to login when the token has expired
const apiFetch = async (url, options) => {
    const response = await fetch(url, options);

    if (response.status === 401) {
        localStorage.removeItem('token');
        window.location.replace('login.html');
    }

    return response;
};

const showMessage = (text, isError = false) => {
    message.textContent = text;
    message.classList.toggle('error-message', isError);
};

// Set today's date
const today = new Date();
const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0')
].join('-');

dateInput.value = todayString;
selectedDate.value = todayString;

// Fetch existing tasks for optional linking
const fetchTasks = async () => {
    try {
        const response = await apiFetch('/api/tasks', {
            headers
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        data.tasks.forEach(task => {
            const option = document.createElement('option');

            option.value = task._id;
            option.textContent = task.title;

            taskInput.appendChild(option);
        });

    } catch (error) {
        showMessage(error.message, true);
    }
};

// Fetch schedules for selected date
const fetchSchedules = async () => {
    try {
        const date = selectedDate.value;

        if (!date) {
            return;
        }

        const response = await apiFetch(
            `/api/planner?date=${encodeURIComponent(date)}`,
            { headers }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        displaySchedules(data.schedules);

    } catch (error) {
        showMessage(error.message, true);
    }
};

// Display schedules
const displaySchedules = (schedules) => {
    scheduleList.innerHTML = '';

    if (schedules.length === 0) {
        scheduleList.textContent = 'No schedules planned for this day.';
        return;
    }

    schedules.forEach(schedule => {
        const card = document.createElement('div');

        const title = document.createElement('h3');
        title.textContent = schedule.title;

        const description = document.createElement('p');
        description.textContent = schedule.description || '';

        const time = document.createElement('p');
        time.textContent =
            `${schedule.startTime} - ${schedule.endTime}`;

        const linkedTask = document.createElement('p');
        linkedTask.textContent = schedule.task
            ? `Linked task: ${schedule.task.title}`
            : 'No linked task';

        const editBtn = document.createElement('button');
        editBtn.textContent = 'Edit';
        editBtn.className = 'button-secondary';

        editBtn.addEventListener('click', () => {
            startEditing(schedule);
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = 'Delete';
        deleteBtn.className = 'button-danger';

        deleteBtn.addEventListener('click', () => {
            deleteSchedule(schedule._id);
        });

        card.append(
            title,
            description,
            time,
            linkedTask,
            editBtn,
            deleteBtn
        );

        scheduleList.appendChild(card);
    });
};

// Start editing a schedule
const startEditing = (schedule) => {
    editingScheduleId = schedule._id;

    document.getElementById('title').value = schedule.title;
    document.getElementById('description').value =
        schedule.description || '';

    dateInput.value = schedule.date.split('T')[0];
    selectedDate.value = schedule.date.split('T')[0];

    document.getElementById('startTime').value =
        schedule.startTime;

    document.getElementById('endTime').value =
        schedule.endTime;

    taskInput.value = schedule.task?._id || '';

    submitBtn.textContent = 'Save Changes';
    cancelEditBtn.hidden = false;

    showMessage('Editing: ' + schedule.title);

    plannerForm.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
    });
};

// Cancel editing
const cancelEditing = () => {
    editingScheduleId = null;

    plannerForm.reset();

    dateInput.value = selectedDate.value;

    submitBtn.textContent = 'Add Schedule';
    cancelEditBtn.hidden = true;

    showMessage('');
};

cancelEditBtn.addEventListener('click', cancelEditing);

// Create or update schedule
plannerForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const scheduleData = {
        title: document.getElementById('title').value.trim(),
        description: document.getElementById('description').value,
        date: dateInput.value,
        startTime: document.getElementById('startTime').value,
        endTime: document.getElementById('endTime').value,
        task: taskInput.value || null
    };

    try {
        const isEditing = editingScheduleId !== null;

        const url = isEditing
            ? `/api/planner/${editingScheduleId}`
            : '/api/planner';

        const response = await apiFetch(url, {
            method: isEditing ? 'PUT' : 'POST',
            headers,
            body: JSON.stringify(scheduleData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        cancelEditing();

        showMessage(isEditing
            ? 'Schedule updated successfully'
            : 'Schedule created successfully');

        selectedDate.value = scheduleData.date;

        await fetchSchedules();

    } catch (error) {
        showMessage(error.message, true);
    }
});

// Delete schedule
const deleteSchedule = async (id) => {
    if (!confirm('Are you sure you want to delete this schedule?')) {
        return;
    }

    try {
        const response = await apiFetch(`/api/planner/${id}`, {
            method: 'DELETE',
            headers
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        if (editingScheduleId === id) {
            cancelEditing();
        }

        showMessage('Schedule deleted successfully');

        await fetchSchedules();

    } catch (error) {
        showMessage(error.message, true);
    }
};

// Change selected date
selectedDate.addEventListener('change', () => {
    if (editingScheduleId !== null) {
        cancelEditing();
    }

    dateInput.value = selectedDate.value;
    fetchSchedules();
});

// Logout
document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.removeItem('token');
    window.location.href = 'login.html';
});

// Initial loading
if (token) {
    fetchTasks();
    fetchSchedules();
}
