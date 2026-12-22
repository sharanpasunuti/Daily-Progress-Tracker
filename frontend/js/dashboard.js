const token = localStorage.getItem('token');

if (!token) {
    window.location.replace('login.html');
}

const welcome = document.getElementById('welcome');

async function apiRequest(url) {
    const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
    });

    const data = await response.json();

    if (response.status === 401) {
        localStorage.removeItem('token');
        window.location.replace('login.html');
        throw new Error('Session expired');
    }

    if (!response.ok) {
        throw new Error(data.message || 'Request failed');
    }

    return data;
}

function formatFocusTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
}

function renderPrioritizedTasks(tasks) {
    const priorityList = document.getElementById('priorityList');
    priorityList.innerHTML = '';

    if (!tasks.length) {
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        empty.textContent = 'No active tasks. Create a task to receive recommendations.';
        priorityList.appendChild(empty);
        return;
    }

    tasks.slice(0, 5).forEach((task, index) => {
        const card = document.createElement('article');
        card.className = 'priority-card';

        const rank = document.createElement('span');
        rank.className = 'priority-rank';
        rank.textContent = `#${index + 1}`;

        const content = document.createElement('div');
        content.className = 'priority-content';

        const title = document.createElement('h3');
        title.textContent = task.title;

        const reason = document.createElement('p');
        reason.textContent = task.priorityReason;

        const meta = document.createElement('span');
        meta.className = 'priority-score';
        meta.textContent = `Priority score: ${task.priorityScore}`;

        content.append(title, reason, meta);

        const open = document.createElement('a');
        open.href = `tasks.html?status=${encodeURIComponent(task.status)}#taskList`;
        open.className = 'button-secondary';
        open.textContent = 'View task list';

        card.append(rank, content, open);
        priorityList.appendChild(card);
    });
}

async function loadDashboard() {
    try {
        const [userData, taskData, focusData, prioritizedData] = await Promise.all([
            apiRequest('/api/auth/me'),
            apiRequest('/api/tasks'),
            apiRequest('/api/focus/summary'),
            apiRequest('/api/tasks/prioritized')
        ]);

        welcome.textContent = `Welcome, ${userData.user.username}!`;

        const tasks = taskData.tasks || [];
        const totalFocusSeconds = focusData.totalFocusSeconds || 0;

        const totalTasks = tasks.length;
        const completedTasks = tasks.filter(task => task.status === 'Completed').length;
        const pendingTasks = tasks.filter(task => task.status === 'Pending').length;
        const inProgressTasks = tasks.filter(task => task.status === 'In Progress').length;

        const completionPercentage = totalTasks
            ? Math.round((completedTasks / totalTasks) * 100)
            : 0;

        document.getElementById('totalTasks').textContent = totalTasks;
        document.getElementById('completedTasks').textContent = completedTasks;
        document.getElementById('pendingTasks').textContent = pendingTasks;
        document.getElementById('inProgressTasks').textContent = inProgressTasks;
        document.getElementById('completionPercentage').textContent = `${completionPercentage}%`;
        document.getElementById('focusTime').textContent = formatFocusTime(totalFocusSeconds);

        renderPrioritizedTasks(prioritizedData.tasks || []);
    } catch (error) {
        if (error.message !== 'Session expired') {
            document.getElementById('analyticsMessage').textContent =
                `Unable to load dashboard data: ${error.message}`;
        }
    }
}

document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.removeItem('token');
    window.location.replace('login.html');
});

loadDashboard();
