const loginForm = document.querySelector('#login-form');
const loginPanel = document.querySelector('#login-panel');
const accountPanel = document.querySelector('#account-panel');
const loginButton = document.querySelector('#login-button');
const logoutButton = document.querySelector('#logout-button');
const welcome = document.querySelector('#welcome');
const message = document.querySelector('#message');

const TOKEN_KEY = 'couleurs-token';

function showAccount(user) {
  welcome.textContent = `Bonjour ${user.username} !`;
  loginPanel.hidden = true;
  accountPanel.hidden = false;
  loginForm.reset();
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  message.textContent = '';
  loginButton.disabled = true;
  loginButton.textContent = 'Connexion…';

  try {
    const response = await fetch('/users/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: loginForm.elements.email.value.trim(),
        password: loginForm.elements.password.value
      })
    });

    const data = await response.json();

    if (!response.ok) {
      message.textContent = data.message;
      return;
    }

    sessionStorage.setItem(TOKEN_KEY, data.token);
    showAccount(data.user);
  } catch {
    message.textContent = 'Connexion impossible. Vérifie que le serveur est lancé.';
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = 'Se connecter';
  }
});

logoutButton.addEventListener('click', () => {
  sessionStorage.removeItem(TOKEN_KEY);
  accountPanel.hidden = true;
  loginPanel.hidden = false;
  welcome.textContent = '';
  message.textContent = '';
  loginForm.elements.email.focus();
});

async function restoreSession() {
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (!token) return;

  loginButton.disabled = true;

  try {
    const response = await fetch('/users/me', {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (response.status === 401) {
      sessionStorage.removeItem(TOKEN_KEY);
      message.textContent = 'Ta session a expiré. Reconnecte-toi.';
      return;
    }

    if (!response.ok) {
      throw new Error('Profil indisponible.');
    }

    showAccount(await response.json());
  } catch {
    message.textContent = 'Impossible de récupérer ta session. Réessaie de te connecter.';
  } finally {
    loginButton.disabled = false;
  }
}

restoreSession();