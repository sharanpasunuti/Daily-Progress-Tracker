const registerForm = document.getElementById('registerForm');
const loginForm = document.getElementById('loginForm');
const message = document.getElementById('message');

async function submitAuth(url, payload) {
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Request failed');
    }

    return data;
}

if (registerForm) {
    registerForm.addEventListener('submit', async event => {
        event.preventDefault();

        const button = registerForm.querySelector('button[type="submit"]');
        button.disabled = true;
        message.textContent = 'Creating your account...';
        message.classList.remove('error-message');

        try {
            await submitAuth('/api/auth/register', {
                username: document.getElementById('username').value.trim(),
                email: document.getElementById('email').value.trim(),
                password: document.getElementById('password').value
            });

            message.textContent = 'Registration successful. Redirecting to login...';
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 700);
        } catch (error) {
            message.textContent = error.message;
            message.classList.add('error-message');
            button.disabled = false;
        }
    });
}

if (loginForm) {
    loginForm.addEventListener('submit', async event => {
        event.preventDefault();

        const button = loginForm.querySelector('button[type="submit"]');
        button.disabled = true;
        message.textContent = 'Signing in...';
        message.classList.remove('error-message');

        try {
            const data = await submitAuth('/api/auth/login', {
                email: document.getElementById('email').value.trim(),
                password: document.getElementById('password').value
            });

            localStorage.setItem('token', data.token);
            window.location.href = 'dashboard.html';
        } catch (error) {
            message.textContent = error.message;
            message.classList.add('error-message');
            button.disabled = false;
        }
    });
}
