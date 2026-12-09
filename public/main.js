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

const createButton = document.querySelector('#create-button');
const lobbiesPanel = document.querySelector('#lobbies-panel');
const lobbyPanel = document.querySelector('#lobby-panel');
const lobbyTitle = document.querySelector('#lobby-title');
const lobbyCount = document.querySelector('#lobby-count');
const playersList = document.querySelector('#players-list');
const backButton = document.querySelector('#back-button');

const loginTitle = document.querySelector('#login-title');
const usernameField = document.querySelector('#username-field');
const switchAuthButton = document.querySelector('#switch-auth-button');

let registrationMode = false;

let lobbySocket = null;
let currentLobby = null;

const lobbyStatus = document.querySelector('#lobby-status');
const startButton = document.querySelector('#start-button');

let startPending = false;

const roundPanel = document.querySelector('#round-panel');
const roundTimer = document.querySelector('#round-timer');
const board = document.querySelector('#board');
const resultsPanel = document.querySelector('#results-panel');
const resultsList = document.querySelector('#results-list');

const createForm = document.querySelector('#create-form');
const createSubmit = document.querySelector('#create-submit');
const createCancel = document.querySelector('#create-cancel');
const customBoard = document.querySelector('#custom-board');
const lobbySettings = document.querySelector('#lobby-settings');
const roundTitle = document.querySelector('#round-title');
const resultsTitle = document.querySelector('#results-title');
const nextRound = document.querySelector('#next-round');

let currentRound = null;
let clockOffset = 0;
let timerId = null;
let nextRoundTimerId = null;

function setRegistrationMode(enabled) {
    registrationMode = enabled;
    usernameField.hidden = !enabled;
    loginForm.elements.username.required = enabled;
    loginForm.elements.password.minLength = enabled ? 12 : 1;
    loginForm.elements.password.autocomplete =
        enabled ? 'new-password' : 'current-password';

    loginTitle.textContent = enabled ? 'Créer un compte' : 'Connexion';
    loginButton.textContent = enabled ? 'Créer mon compte' : 'Se connecter';
    switchAuthButton.textContent =
        enabled ? 'J’ai déjà un compte' : 'Créer un compte';
}

switchAuthButton.addEventListener('click', () => {
    message.textContent = '';
    setRegistrationMode(!registrationMode);
});

let currentUser = null;
let lobbyActionPending = false;

function showAccount(user) {
    currentUser = user;
    lobbiesPanel.hidden = false;
    lobbyPanel.hidden = true;
    hideCreateForm();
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
    switchAuthButton.disabled = true;

    const email = loginForm.elements.email.value.trim();
    const password = loginForm.elements.password.value;
    let accountCreated = false;

    try {
        if (registrationMode) {
            loginButton.textContent = 'Création…';

            const registration = await fetch('/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: loginForm.elements.username.value.trim(),
                    email,
                    password
                })
            });

            const data = await registration.json();

            if (!registration.ok) {
                message.textContent = data.message;
                return;
            }

            accountCreated = true;
            setRegistrationMode(false);
        }

        loginButton.textContent = 'Connexion…';

        const response = await fetch('/users/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            message.textContent = accountCreated
                ? `Compte créé. Reconnecte-toi pour continuer. ${data.message}`
                : data.message;
            return;
        }

        sessionStorage.setItem(TOKEN_KEY, data.token);
        setRegistrationMode(false);
        showAccount(data.user);
    } catch {
        message.textContent = accountCreated
            ? 'Compte créé. Réessaie de te connecter.'
            : 'Connexion impossible. Vérifie que le serveur est lancé.';
    } finally {
        loginButton.disabled = false;
        switchAuthButton.disabled = false;
        loginButton.textContent =
            registrationMode ? 'Créer mon compte' : 'Se connecter';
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
            const label = document.createElement('p');

            label.textContent =
                `Salon ${game.id.slice(-6)} — ${game.players.length}/4 joueurs`;

            const button = document.createElement('button');
            button.type = 'button';

            const alreadyJoined = game.players.includes(currentUser.id);

            button.textContent = alreadyJoined ? 'Reprendre' : 'Rejoindre';
            button.disabled = !alreadyJoined && game.players.length >= 4;

            if (button.disabled) {
                button.textContent = 'Complet';
            }

            button.addEventListener('click', () => {
                enterLobby(game, alreadyJoined, button);
            });

            item.append(label, button);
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

async function gameRequest(path, token, body) {
    const response = await fetch(path, {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        },
        body: body === undefined ? undefined : JSON.stringify(body)
    });

    const data = await response.json();

    if (response.status === 401) {
        if (sessionStorage.getItem(TOKEN_KEY) === token) {
            logoutButton.click();
            message.textContent = 'Ta session a expiré. Reconnecte-toi.';
        }

        throw new Error('Connexion nécessaire.');
    }

    if (!response.ok) {
        throw new Error(data.message || 'La requête a échoué.');
    }

    return data;
}
function renderLobby(game) {
    lobbyTitle.textContent = `Salon ${game.id.slice(-6)}`;
    lobbyCount.textContent = `${game.players.length}/4 joueurs`;
    lobbySettings.textContent = describeSettings(game.settings);
    playersList.replaceChildren();

    game.players.forEach((playerId, index) => {
        const item = document.createElement('li');
        const details = [];

        if (playerId === currentUser.id) {
            details.push('toi');
        }

        if (playerId === game.createdBy) {
            details.push('créateur');
        }

        const suffix = details.length > 0 ? ` (${details.join(', ')})` : '';
        item.textContent = `Joueur ${index + 1}${suffix}`;

        playersList.appendChild(item);
    });

    startButton.hidden = game.createdBy !== currentUser.id;

    startButton.disabled =
        startPending ||
        !lobbySocket?.connected ||
        game.players.length < 2 ||
        game.status !== 'waiting';

    if (game.status === 'in_progress') {
        startButton.textContent = 'Partie en cours';
    } else if (game.status === 'finished') {
        startButton.textContent = 'Partie terminée';
    } else if (startPending) {
        startButton.textContent = 'Lancement…';
    } else if (game.players.length < 2) {
        startButton.textContent = 'En attente d’un autre joueur';
    } else {
        startButton.textContent = 'Lancer la partie';
    }

    if (game.status === 'in_progress') {
        lobbyStatus.textContent = 'Partie lancée ! La manche est en cours.';
    } else if (game.status === 'finished') {
        lobbyStatus.textContent = 'La partie est terminée.';
    } else if (game.createdBy === currentUser.id) {
        lobbyStatus.textContent = game.players.length < 2
            ? 'Il faut au moins deux joueurs pour lancer la partie.'
            : 'Les joueurs sont prêts. Tu peux lancer la partie.';
    } else {
        lobbyStatus.textContent = 'En attente du lancement par le créateur.';
    }

    lobbiesPanel.hidden = true;
    lobbyPanel.hidden = currentRound !== null;
}

// Exemple : « 3 manches de 40 s · plateau 14 × 20 »
function describeSettings(settings) {
    if (!settings) return '';

    const { rounds, roundSeconds, board } = settings;
    const roundsLabel = rounds > 1 ? `${rounds} manches` : '1 manche';

    return `${roundsLabel} de ${roundSeconds} s · plateau ${board.width} × ${board.height}`;
}

async function enterLobby(game, alreadyJoined, button) {
    if (lobbyActionPending) return;

    const token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) return;

    lobbyActionPending = true;
    button.disabled = true;
    message.textContent = '';

    try {
        const updated = alreadyJoined
            ? await gameRequest(`/games/${game.id}`, token)
            : await gameRequest(`/games/${game.id}/join`, token, {});

        if (sessionStorage.getItem(TOKEN_KEY) !== token) return;

        showLobby(updated);
    } catch (error) {
        if (sessionStorage.getItem(TOKEN_KEY) === token) {
            message.textContent = error.message;
        }
    } finally {
        lobbyActionPending = false;
        button.disabled = false;
    }
}

// Création d'un salon : le créateur choisit les réglages une seule fois.
// Ils valent pour toutes les manches de la partie.
function hideCreateForm() {
    createForm.hidden = true;
    createButton.hidden = false;
}

createButton.addEventListener('click', () => {
    message.textContent = '';
    createButton.hidden = true;
    createForm.hidden = false;
    createForm.elements.rounds.focus();
});

createCancel.addEventListener('click', hideCreateForm);

createForm.elements.board.addEventListener('change', () => {
    customBoard.hidden = createForm.elements.board.value !== 'custom';
});

function readSettings() {
    const { rounds, roundSeconds, board, boardWidth, boardHeight } =
        createForm.elements;

    return {
        rounds: Number(rounds.value),
        roundSeconds: Number(roundSeconds.value),
        board: board.value === 'custom'
            ? { width: Number(boardWidth.value), height: Number(boardHeight.value) }
            : board.value
    };
}

createForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (lobbyActionPending) return;

    const token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) return;

    lobbyActionPending = true;
    createSubmit.disabled = true;
    message.textContent = '';

    try {
        const response = await fetch('/minigames');

        if (!response.ok) {
            throw new Error('Impossible de récupérer les mini-jeux.');
        }

        const miniGames = await response.json();
        const conquest = miniGames.find(
            (game) => game.slug === 'conquete-de-couleurs'
        );

        if (!conquest) {
            throw new Error('Conquête de couleurs est indisponible.');
        }

        if (sessionStorage.getItem(TOKEN_KEY) !== token) return;

        const game = await gameRequest('/games', token, {
            miniGameIds: [conquest.id],
            settings: readSettings()
        });

        if (sessionStorage.getItem(TOKEN_KEY) !== token) return;

        hideCreateForm();
        showLobby(game);
    } catch (error) {
        if (sessionStorage.getItem(TOKEN_KEY) === token) {
            message.textContent = error.message;
        }
    } finally {
        lobbyActionPending = false;
        createSubmit.disabled = false;
    }
});

backButton.addEventListener('click', () => {
    lobbyPanel.hidden = true;
    lobbiesPanel.hidden = false;
    message.textContent = '';
    loadGames(1);
});

function closeLobbyConnection() {
    lobbySocket?.disconnect();
    lobbySocket = null;
    currentLobby = null;
    stopRound();
}

function stopRound() {
    clearInterval(timerId);
    clearInterval(nextRoundTimerId);
    currentRound = null;
    roundPanel.hidden = true;
}

function showRound(round, serverNow) {
    clockOffset = serverNow - Date.now();
    currentRound = round;
    lobbyPanel.hidden = true;
    roundPanel.hidden = false;
    resultsPanel.hidden = true;
    clearInterval(nextRoundTimerId);
    roundTitle.textContent = round.total > 1
        ? `Manche ${round.index + 1} sur ${round.total}`
        : 'Manche en cours';
    board.inert = round.finishedAt !== undefined;
    board.style.gridTemplateColumns = `repeat(${round.width}, 1fr)`;
    board.replaceChildren();

    round.grid.forEach((row, y) => {
        row.forEach((owner, x) => {
            const cell = document.createElement('button');
            cell.type = 'button';
            cell.className = 'cell';
            cell.addEventListener('click', () => paint(x, y));
            board.appendChild(cell);
            setCell(x, y, owner);
        });
    });

    startTimer();
}

function setCell(x, y, owner) {
    currentRound.grid[y][x] = owner;
    const cell = board.children[y * currentRound.width + x];
    cell.style.background = owner ? currentRound.colors[owner] : '#ffffff';
}

function startTimer() {
    const tick = () => {
        const remaining = currentRound.endsAt - (Date.now() + clockOffset);
        roundTimer.textContent = `Temps restant : ${Math.max(0, Math.ceil(remaining / 1000))} s`;

        if (remaining <= 0) {
            clearInterval(timerId);
        }
    };

    tick();
    clearInterval(timerId);
    timerId = setInterval(tick, 250);
}

async function paint(x, y) {
    if (!currentRound || !lobbySocket?.connected) return;

    try {
        const reply = await lobbySocket
            .timeout(4000)
            .emitWithAck('round:paint', currentLobby.id, { x, y });

        if (!reply.ok) {
            message.textContent = reply.message;
        }
    } catch {
        message.textContent = 'Appui non envoyé. Vérifie ta connexion.';
    }
}

function playerLabel(playerId) {
    if (playerId === currentUser.id) return 'Toi';
    return `Joueur ${currentLobby.players.indexOf(playerId) + 1}`;
}

function showResults(event) {
    board.inert = true;
    clearInterval(timerId);
    roundTimer.textContent = 'Manche terminée';
    resultsPanel.hidden = false;
    resultsList.replaceChildren();

    const isFinal = event.status === 'finished';
    resultsTitle.textContent = isFinal ? 'Classement final' : 'Classement provisoire';

    // Points gagnés pendant la manche qui vient de se terminer.
    const roundPoints = new Map(
        event.scores.map(({ playerId, points }) => [playerId, points])
    );

    event.leaderboard.forEach((entry) => {
        const item = document.createElement('li');
        const gained = roundPoints.get(entry.playerId) ?? 0;

        item.textContent =
            `${playerLabel(entry.playerId)} : ${entry.totalPoints} point(s) (+${gained} cette manche)`;
        resultsList.appendChild(item);
    });

    clearInterval(nextRoundTimerId);
    nextRound.textContent = '';

    if (!event.nextRoundAt) return;

    clockOffset = event.serverNow - Date.now();

    const tick = () => {
        const remaining = event.nextRoundAt - (Date.now() + clockOffset);
        const seconds = Math.max(0, Math.ceil(remaining / 1000));

        nextRound.textContent = `Manche ${event.roundIndex + 2} sur ${event.totalRounds} dans ${seconds} s`;

        if (remaining <= 0) {
            clearInterval(nextRoundTimerId);
        }
    };

    tick();
    nextRoundTimerId = setInterval(tick, 250);
}

function showLobby(game) {
    closeLobbyConnection();

    const token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) return;

    currentLobby = game;
    renderLobby(game);

    const socket = io({
        auth: { token },
        autoConnect: false
    });

    lobbySocket = socket;
    message.textContent = 'Connexion au salon…';

    socket.on('connect', async () => {
        try {
            const response = await socket.timeout(4000).emitWithAck(
                'lobby:subscribe',
                game.id
            );

            if (lobbySocket !== socket) return;

            if (!response.ok) {
                throw new Error(response.message);
            }

            currentLobby = {
                ...currentLobby,
                createdBy: response.lobby.createdBy,
                players: response.lobby.players,
                miniGames: response.lobby.miniGames,
                settings: response.lobby.settings,
                status: response.lobby.status
            };

            renderLobby(currentLobby);
            message.textContent = '';

            if (response.round) {
                showRound(response.round, response.serverNow);
            }
        } catch (error) {
            if (lobbySocket !== socket) return;

            message.textContent =
                error.message || 'Impossible de se connecter au salon.';

            closeLobbyConnection();
        }
    });

    socket.on('lobby:updated', (event) => {
        if (
            lobbySocket !== socket ||
            event.gameId !== currentLobby?.id
        ) {
            return;
        }

        currentLobby = {
            ...currentLobby,
            players: event.players,
            status: event.status
        };

        renderLobby(currentLobby);
    });

    socket.on('disconnect', () => {
        if (lobbySocket !== socket) return;

        renderLobby(currentLobby);
        message.textContent = 'Connexion interrompue. Reconnexion en cours…';
    });

    socket.on('connect_error', (error) => {
        if (lobbySocket !== socket) return;

        message.textContent = `Connexion au salon impossible. ${error.message}`;
    });

    socket.on('game:started', (event) => {
        if (
            lobbySocket !== socket ||
            event.gameId !== currentLobby?.id
        ) {
            return;
        }

        currentLobby = {
            ...currentLobby,
            status: event.status
        };

        renderLobby(currentLobby);
    });

    socket.on('round:state', (event) => {
        if (lobbySocket !== socket || event.gameId !== currentLobby?.id) return;

        showRound(event.round, event.serverNow);
    });

    socket.on('round:cellPainted', (event) => {
        if (lobbySocket !== socket || event.gameId !== currentLobby?.id) return;

        event.changedCells.forEach(({ x, y, playerId }) => setCell(x, y, playerId));
    });

    socket.on('round:ended', (event) => {
        if (lobbySocket !== socket || event.gameId !== currentLobby?.id) return;

        board.inert = true;
        clearInterval(timerId);
        roundTimer.textContent = 'Manche terminée';
    });

    socket.on('round:results', (event) => {
        if (lobbySocket !== socket || event.gameId !== currentLobby?.id) return;

        showResults(event);
    });

    socket.connect();
}

backButton.addEventListener('click', closeLobbyConnection);
logoutButton.addEventListener('click', closeLobbyConnection);

startButton.addEventListener('click', async () => {
    if (
        startPending ||
        !currentLobby ||
        currentLobby.status !== 'waiting' ||
        currentLobby.createdBy !== currentUser.id ||
        currentLobby.players.length < 2 ||
        !lobbySocket?.connected
    ) {
        return;
    }

    const gameId = currentLobby.id;
    const socket = lobbySocket;
    const token = sessionStorage.getItem(TOKEN_KEY);

    if (!token) return;

    startPending = true;
    message.textContent = '';
    renderLobby(currentLobby);

    try {
        const game = await gameRequest(
            `/games/${gameId}/start`,
            token,
            {}
        );

        if (lobbySocket !== socket) return;

        currentLobby = game;
        renderLobby(currentLobby);
    } catch (error) {
        if (lobbySocket !== socket) return;

        message.textContent = error.message;
    } finally {
        startPending = false;

        if (lobbySocket === socket && currentLobby) {
            renderLobby(currentLobby);
        }
    }
});

restoreSession();