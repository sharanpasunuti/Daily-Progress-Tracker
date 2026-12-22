const token = localStorage.getItem('token');

if (!token) {
    window.location.replace('login.html');
}

const taskForm = document.getElementById('taskForm');
const taskList = document.getElementById('taskList');
const message = document.getElementById('message');
const statusFilter = document.getElementById('statusFilter');
const submitBtn = document.getElementById('submitBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const taskCount = document.getElementById('taskCount');

let tasks = [];
let editingTaskId = null;
let firstLoad = true;

const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`
};

const params = new URLSearchParams(window.location.search);
const requestedStatus = params.get('status');

if (['All', 'Pending', 'In Progress', 'Completed'].includes(requestedStatus)) {
    statusFilter.value = requestedStatus;
}

async function request(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: { ...headers, ...(options.headers || {}) }
    });

    const data = await response.json();

    if (response.status === 401) {
        localStorage.removeItem('token');
        window.location.replace('login.html');
        throw new Error('Session expired. Please log in again.');
    }

    if (!response.ok) {
        throw new Error(data.message || 'Request failed');
    }

    return data;
}

function showMessage(text, isError = false) {
    message.textContent = text;
    message.classList.toggle('error-message', isError);
}

function displayTasks() {
    taskList.innerHTML = '';

    const selectedStatus = statusFilter.value;
    const filteredTasks = selectedStatus === 'All'
        ? tasks
        : tasks.filter(task => task.status === selectedStatus);

    taskCount.textContent = `${filteredTasks.length} ${selectedStatus === 'All' ? '' : selectedStatus.toLowerCase() + ' '}task(s)`;

    if (filteredTasks.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        empty.textContent = selectedStatus === 'All'
            ? 'No tasks yet. Create your first task above.'
            : `No ${selectedStatus.toLowerCase()} tasks found.`;
        taskList.appendChild(empty);
        return;
    }

    filteredTasks.forEach(task => {
        const card = document.createElement('article');
        card.className = 'task-card';

        const top = document.createElement('div');
        top.className = 'task-card-top';

        const title = document.createElement('h3');
        title.textContent = task.title;

        const priority = document.createElement('span');
        priority.className = `priority-pill priority-${task.priority.toLowerCase()}`;
        priority.textContent = `${task.priority} priority`;

        top.append(title, priority);

        const description = document.createElement('p');
        description.className = 'task-description';
        description.textContent = task.description || 'No description provided.';

        const details = document.createElement('div');
        details.className = 'task-meta';

        const category = document.createElement('span');
        category.textContent = task.category || 'General';

        const deadline = document.createElement('span');
        deadline.textContent = task.deadline
            ? `Due ${new Date(task.deadline).toLocaleDateString(undefined, { timeZone: 'UTC' })}`
            : 'No deadline';

        const duration = document.createElement('span');
        duration.textContent = `${task.estimatedDuration} min`;

        details.append(category, deadline, duration);

        const statusLabel = document.createElement('label');
        statusLabel.className = 'status-control';
        statusLabel.textContent = 'Task status';

        const status = document.createElement('select');
        ['Pending', 'In Progress', 'Completed'].forEach(value => {
            const option = document.createElement('option');
            option.value = value;
            option.textContent = value;
            status.appendChild(option);
        });
        status.value = task.status;
        status.addEventListener('change', async () => {
            status.disabled = true;
            await updateTask(task._id, { status: status.value });
            status.disabled = false;
        });
        statusLabel.appendChild(status);

        const actions = document.createElement('div');
        actions.className = 'task-actions';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'button-secondary';
        editBtn.textContent = 'Edit';
        editBtn.addEventListener('click', () => startEditing(task));

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'button-danger';
        deleteBtn.textContent = 'Delete';
        deleteBtn.addEventListener('click', () => deleteTask(task._id));

        actions.append(editBtn, deleteBtn);
        card.append(top, description, details, statusLabel, actions);
        taskList.appendChild(card);
    });
}

function startEditing(task) {
    editingTaskId = task._id;

    document.getElementById('title').value = task.title;
    document.getElementById('description').value = task.description || '';
    document.getElementById('category').value = task.category || 'General';
    document.getElementById('priority').value = task.priority || 'Medium';
    document.getElementById('deadline').value = task.deadline
        ? task.deadline.slice(0, 10)
        : '';
    document.getElementById('estimatedDuration').value = task.estimatedDuration || 30;

    document.getElementById('formHeading').textContent = 'Edit Task';
    submitBtn.textContent = 'Save Changes';
    cancelEditBtn.hidden = false;

    showMessage(`Editing: ${task.title}`);
    document.getElementById('taskFormSection').scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });
}

function cancelEditing() {
    editingTaskId = null;
    taskForm.reset();
    document.getElementById('estimatedDuration').value = 30;
    document.getElementById('formHeading').textContent = 'Create a Task';
    submitBtn.textContent = 'Add Task';
    cancelEditBtn.hidden = true;
}

async function fetchTasks() {
    try {
        const data = await request('/api/tasks');
        tasks = data.tasks || [];
        displayTasks();

        if (firstLoad && (window.location.hash === '#taskList' || requestedStatus)) {
            requestAnimationFrame(() => {
                document.getElementById('taskListSection').scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            });
        }
        firstLoad = false;
    } catch (error) {
        showMessage(error.message, true);
    }
}

async function updateTask(id, updates) {
    try {
        await request(`/api/tasks/${id}`, {
            method: 'PUT',
            body: JSON.stringify(updates)
        });
        showMessage('Task updated successfully.');
        await fetchTasks();
    } catch (error) {
        showMessage(error.message, true);
        await fetchTasks();
    }
}

async function deleteTask(id) {
    if (!window.confirm('Are you sure you want to delete this task?')) return;

    try {
        await request(`/api/tasks/${id}`, { method: 'DELETE' });
        if (editingTaskId === id) cancelEditing();
        showMessage('Task deleted successfully.');
        await fetchTasks();
    } catch (error) {
        showMessage(error.message, true);
    }
}

taskForm.addEventListener('submit', async event => {
    event.preventDefault();

    const taskData = {
        title: document.getElementById('title').value.trim(),
        description: document.getElementById('description').value.trim(),
        category: document.getElementById('category').value,
        priority: document.getElementById('priority').value,
        deadline: document.getElementById('deadline').value || null,
        estimatedDuration: Number(document.getElementById('estimatedDuration').value)
    };

    try {
        const isEditing = editingTaskId !== null;
        await request(
            isEditing ? `/api/tasks/${editingTaskId}` : '/api/tasks',
            {
                method: isEditing ? 'PUT' : 'POST',
                body: JSON.stringify(taskData)
            }
        );

        cancelEditing();
        showMessage(isEditing ? 'Task updated successfully.' : 'Task created successfully.');
        await fetchTasks();
    } catch (error) {
        showMessage(error.message, true);
    }
});

cancelEditBtn.addEventListener('click', () => {
    cancelEditing();
    showMessage('');
});

statusFilter.addEventListener('change', () => {
    const url = new URL(window.location.href);
    url.searchParams.set('status', statusFilter.value);
    url.hash = 'taskList';
    window.history.replaceState({}, '', url);
    displayTasks();
});

document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.removeItem('token');
    window.location.replace('login.html');
});

fetchTasks();
