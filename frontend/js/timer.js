
const token = localStorage.getItem('token');

if (!token) {
    window.location.href = 'login.html';
}

const timerDisplay = document.getElementById('timerDisplay');
const timerTitle = document.getElementById('timerTitle');
const sessionTitle = document.getElementById('sessionTitle');
const taskSelect = document.getElementById('taskSelect');
const timerMessage = document.getElementById('timerMessage');

const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resumeBtn = document.getElementById('resumeBtn');
const stopBtn = document.getElementById('stopBtn');

let currentSession = null;
let elapsedSeconds = 0;
let interval = null;

async function apiRequest(url, method = 'GET', body = null) {
    const options = {
        method,
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    };

    if (body) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);
    const data = await response.json();

    if (response.status === 401) {
        localStorage.removeItem('token');
        window.location.replace('login.html');
    }

    if (!response.ok) {
        throw new Error(data.message || 'Request failed');
    }

    return data;
}

function formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// Saved time plus the time since the last start/resume
function liveSeconds(session) {
    if (session.status !== 'Running') return session.durationSeconds;

    const running = Math.floor((Date.now() - new Date(session.lastResumedAt).getTime()) / 1000);
    return session.durationSeconds + Math.max(0, running);
}

function updateDisplay() {
    timerDisplay.textContent = formatTime(elapsedSeconds);
}

function startClock() {
    stopClock();

    interval = setInterval(() => {
        if (currentSession?.status === 'Running') {
            const runningTime = Math.floor(
                (Date.now() - new Date(currentSession.lastResumedAt).getTime()) / 1000
            );

            elapsedSeconds = currentSession.durationSeconds + Math.max(0, runningTime);
            updateDisplay();
        }
    }, 1000);
}

function stopClock() {
    clearInterval(interval);
    interval = null;
}

function updateControls(status) {
    startBtn.disabled = status !== 'Ready';
    pauseBtn.disabled = status !== 'Running';
    resumeBtn.disabled = status !== 'Paused';
    stopBtn.disabled = !['Running', 'Paused'].includes(status);

    sessionTitle.disabled = status !== 'Ready';
    taskSelect.disabled = status !== 'Ready';
}

async function loadTasks() {
    try {
        const data = await apiRequest('/api/tasks');

        taskSelect.innerHTML = '<option value="">No linked task</option>';

        data.tasks.forEach(task => {
            const option = document.createElement('option');
            option.value = task._id;
            option.textContent = task.title;
            taskSelect.appendChild(option);
        });

    } catch (error) {
        timerMessage.textContent = error.message;
    }
}

async function loadSessions() {
    try {
        const data = await apiRequest('/api/focus');

        const sessionList = document.getElementById('sessionList');
        sessionList.innerHTML = '';

        if (!data.sessions.length) {
            sessionList.textContent = 'No focus sessions recorded yet.';
            return;
        }

        data.sessions.forEach(session => {
            const card = document.createElement('div');
            card.className = 'session-card';

            const title = document.createElement('h3');
            title.textContent = session.title;

            const duration = document.createElement('p');
            duration.textContent = `Duration: ${formatTime(liveSeconds(session))}`;

            const status = document.createElement('p');
            status.textContent = `Status: ${session.status}`;

            const task = document.createElement('p');
            task.textContent = `Task: ${session.task?.title || 'No linked task'}`;

            card.append(title, duration, status, task);
            sessionList.appendChild(card);
        });

    } catch (error) {
        timerMessage.textContent = error.message;
    }
}

async function recoverActiveSession() {
    try {
        const data = await apiRequest('/api/focus');

        const activeSession = data.sessions.find(session =>
            session.status === 'Running' ||
            session.status === 'Paused'
        );

        if (!activeSession) {
            currentSession = null;
            elapsedSeconds = 0;
            updateControls('Ready');
            updateDisplay();
            return;
        }

        currentSession = activeSession;
        elapsedSeconds = activeSession.durationSeconds;

        sessionTitle.value = activeSession.title;
        timerTitle.textContent = activeSession.title;

        if (activeSession.task?._id) {
            taskSelect.value = activeSession.task._id;
        }

        if (activeSession.status === 'Running') {
            updateControls('Running');

            const runningTime = Math.floor(
                (Date.now() - new Date(activeSession.lastResumedAt).getTime()) / 1000
            );

            elapsedSeconds += Math.max(0, runningTime);

            startClock();

            timerMessage.textContent = 'Your active focus session has been restored.';
        } else {
            updateControls('Paused');

            timerMessage.textContent = 'Your paused focus session has been restored.';
        }

        updateDisplay();

    } catch (error) {
        timerMessage.textContent = error.message;
    }
}

startBtn.addEventListener('click', async () => {
    try {
        const title = sessionTitle.value.trim();

        if (!title) {
            timerMessage.textContent = 'Please enter a session title.';
            return;
        }

        startBtn.disabled = true;

        const body = {
            title,
            task: taskSelect.value || null
        };

        const data = await apiRequest('/api/focus/start', 'POST', body);

        currentSession = data.session;
        elapsedSeconds = 0;

        timerTitle.textContent = currentSession.title;

        updateControls('Running');
        updateDisplay();
        startClock();

        timerMessage.textContent = 'Focus session started!';
        await loadSessions();

    } catch (error) {
        timerMessage.textContent = error.message;
        await recoverActiveSession();
    }
});

pauseBtn.addEventListener('click', async () => {
    try {
        stopClock();

        const data = await apiRequest(
            `/api/focus/${currentSession._id}/pause`,
            'PATCH'
        );

        currentSession = data.session;
        elapsedSeconds = currentSession.durationSeconds;

        updateDisplay();
        updateControls('Paused');

        timerMessage.textContent = 'Timer paused.';
        await loadSessions();

    } catch (error) {
        timerMessage.textContent = error.message;

        if (currentSession?.status === 'Running') {
            startClock();
        }
    }
});

resumeBtn.addEventListener('click', async () => {
    try {
        const data = await apiRequest(
            `/api/focus/${currentSession._id}/resume`,
            'PATCH'
        );

        currentSession = data.session;

        updateControls('Running');
        startClock();

        timerMessage.textContent = 'Timer resumed.';
        await loadSessions();

    } catch (error) {
        timerMessage.textContent = error.message;
    }
});

stopBtn.addEventListener('click', async () => {
    try {
        stopClock();

        const data = await apiRequest(
            `/api/focus/${currentSession._id}/stop`,
            'PATCH'
        );

        elapsedSeconds = data.session.durationSeconds;

        currentSession = null;

        updateDisplay();
        updateControls('Ready');

        timerTitle.textContent = 'Ready to Focus?';
        sessionTitle.value = '';
        taskSelect.value = '';

        timerMessage.textContent = 'Focus session saved successfully!';

        await loadSessions();

    } catch (error) {
        timerMessage.textContent = error.message;

        if (currentSession?.status === 'Running') {
            startClock();
        }
    }
});

document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.removeItem('token');
    window.location.href = 'login.html';
});

async function initializeTimer() {
    updateControls('Ready');
    updateDisplay();

    await loadTasks();
    await recoverActiveSession();
    await loadSessions();
}

initializeTimer();
