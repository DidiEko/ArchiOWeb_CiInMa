const loginForm = document.querySelector('#login-form');
const loginPanel = document.querySelector('#login-panel');
const accountPanel = document.querySelector('#account-panel');
const loginButton = document.querySelector('#login-button');
const logoutButton = document.querySelector('#logout-button');
const welcome = document.querySelector('#welcome');
const message = document.querySelector('#message');

const TOKEN_KEY = 'couleurs-token';
const gamesList = document.querySelector('#games-list');
const gamesMessage = document.querySelector('#games-message');
const refreshButton = document.querySelector('#refresh-button');
const previousButton = document.querySelector('#previous-button');
const nextButton = document.querySelector('#next-button');

let currentPage = 1;

function showAccount(user) {
    welcome.textContent = `Bonjour ${user.username} !`;
    loginPanel.hidden = true;
    accountPanel.hidden = false;
    loginForm.reset();
    loadGames(1);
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

async function loadGames(page) {
  const token = sessionStorage.getItem(TOKEN_KEY);

  if (!token) return;

  refreshButton.disabled = true;
  previousButton.disabled = true;
  nextButton.disabled = true;
  gamesMessage.textContent = 'Chargement…';
  gamesList.replaceChildren();

  try {
    const response = await fetch(
      `/games?status=waiting&page=${page}&limit=10`,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );

    const data = await response.json();

    // Ignore la réponse si le joueur s’est déconnecté entre-temps.
    if (sessionStorage.getItem(TOKEN_KEY) !== token) return;

    if (response.status === 401) {
      logoutButton.click();
      message.textContent = 'Ta session a expiré. Reconnecte-toi.';
      return;
    }

    if (!response.ok) {
      throw new Error(data.message);
    }

    currentPage = data.page;

    for (const game of data.items) {
      const item = document.createElement('li');
      item.textContent =
        `Salon ${game.id.slice(-6)} — ${game.players.length}/4 joueurs`;

      gamesList.appendChild(item);
    }

    gamesMessage.textContent = data.items.length === 0
      ? 'Aucun salon en attente sur cette page.'
      : `Page ${data.page} sur ${data.totalPages}`;

    previousButton.disabled = data.page <= 1;
    nextButton.disabled = data.page >= data.totalPages;
  } catch (error) {
    if (sessionStorage.getItem(TOKEN_KEY) !== token) return;

    gamesMessage.textContent =
      error.message || 'Impossible de charger les salons.';
  } finally {
    refreshButton.disabled = false;
  }
}

refreshButton.addEventListener('click', () => loadGames(currentPage));

previousButton.addEventListener('click', () => {
  loadGames(currentPage - 1);
});

nextButton.addEventListener('click', () => {
  loadGames(currentPage + 1);
});

restoreSession();