/**
 * GuessIt - Application UI Controller
 * Coordinates CreativeBackground, GameEngine, Audio, Confetti, Modes, Matrix, and Themes.
 */
document.addEventListener('DOMContentLoaded', () => {
    // Initialize background & modules
    const bg = new CreativeBackground('bg-canvas');
    const game = new GuessItGame({ min: 1, max: 100, mode: 'classic' });
    const audio = new SoundEffects();
    const confetti = new ConfettiCannon('confetti-canvas');

    // DOM Elements
    const guessInput = document.getElementById('guess-input');
    const guessBtn = document.getElementById('guess-btn');
    const restartBtn = document.getElementById('restart-btn');
    const playAgainBtn = document.getElementById('play-again-btn');
    const retryLostBtn = document.getElementById('retry-lost-btn');
    const shareBtn = document.getElementById('share-btn');
    const shareToast = document.getElementById('share-toast');

    // Stats
    const attemptCountEl = document.getElementById('attempt-count');
    const bestScoreEl = document.getElementById('best-score');
    const winStreakEl = document.getElementById('win-streak');
    const livesContainer = document.getElementById('lives-container');
    const livesRow = document.getElementById('lives-row');
    const timerContainer = document.getElementById('timer-container');
    const timerValueEl = document.getElementById('timer-value');
    const timerBar = document.getElementById('timer-bar');

    // Range Tracker
    const rangeMinEl = document.getElementById('range-min');
    const rangeMaxEl = document.getElementById('range-max');
    const rangeFill = document.getElementById('range-fill');

    // Feedback & Thermometer
    const feedbackBox = document.getElementById('feedback-box');
    const feedbackIcon = document.getElementById('feedback-icon');
    const feedbackTitle = document.getElementById('feedback-title');
    const feedbackMessage = document.getElementById('feedback-message');
    const thermometerWrap = document.getElementById('thermometer-wrap');
    const thermoPointer = document.getElementById('thermo-pointer');
    const thermoLabel = document.getElementById('thermo-label');

    // Matrix
    const matrixToggleBtn = document.getElementById('matrix-toggle-btn');
    const matrixWrap = document.getElementById('matrix-wrap');
    const matrixGrid = document.getElementById('matrix-grid');

    // Clues
    const clueParityBtn = document.getElementById('clue-parity-btn');
    const clueSumBtn = document.getElementById('clue-sum-btn');
    const clueDivBtn = document.getElementById('clue-div-btn');
    const activeCluesList = document.getElementById('active-clues-list');

    // History
    const historySection = document.getElementById('history-section');
    const historyList = document.getElementById('history-list');

    // Modals
    const winModal = document.getElementById('win-modal');
    const winAttemptsEl = document.getElementById('win-attempts');
    const winSecretEl = document.getElementById('win-secret');
    const winRankEmojiEl = document.getElementById('win-rank-emoji');
    const winRankTitleEl = document.getElementById('win-rank-title');
    const winRankBadgeEl = document.getElementById('win-rank-badge');
    const winRankDescEl = document.getElementById('win-rank-desc');
    const winStreakCountEl = document.getElementById('win-streak-count');

    const lostModal = document.getElementById('lost-modal');
    const lostSecretEl = document.getElementById('lost-secret');

    const rulesModal = document.getElementById('rules-modal');
    const rulesBtn = document.getElementById('rules-btn');
    const closeRulesBtn = document.getElementById('close-rules-btn');

    // Header Controls
    const soundToggleBtn = document.getElementById('sound-toggle-btn');
    const soundIcon = document.getElementById('sound-icon');
    const musicToggleBtn = document.getElementById('music-toggle-btn');
    const musicIcon = document.getElementById('music-icon');
    const themeSelectBtn = document.getElementById('theme-select-btn');
    const themeIcon = document.getElementById('theme-icon');

    // Game Mode Tabs
    const modeTabs = document.querySelectorAll('.mode-tab');

    // Storage
    const STORAGE_BEST = 'guessit_best_score';
    const STORAGE_STREAK = 'guessit_win_streak';
    const STORAGE_THEME = 'guessit_theme';

    let bestScore = localStorage.getItem(STORAGE_BEST) ? parseInt(localStorage.getItem(STORAGE_BEST), 10) : null;
    let winStreak = localStorage.getItem(STORAGE_STREAK) ? parseInt(localStorage.getItem(STORAGE_STREAK), 10) : 0;
    let currentTheme = localStorage.getItem(STORAGE_THEME) || 'galaxy';

    // Timer Variables
    let blitzTimer = null;
    let blitzSeconds = 45;
    const BLITZ_DURATION = 45;

    // Initialize UI
    applyTheme(currentTheme);
    buildNumberMatrix();
    updateStatsDisplay();
    syncUIWithGameState();

    // Event Listeners
    guessBtn.addEventListener('click', handleGuess);

    guessInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleGuess();
        }
    });

    restartBtn.addEventListener('click', () => {
        audio.playClick();
        handleRestart();
    });

    if (playAgainBtn) {
        playAgainBtn.addEventListener('click', () => {
            audio.playClick();
            closeModals();
            handleRestart();
        });
    }

    if (retryLostBtn) {
        retryLostBtn.addEventListener('click', () => {
            audio.playClick();
            closeModals();
            handleRestart();
        });
    }

    if (shareBtn) {
        shareBtn.addEventListener('click', handleShareScore);
    }

    // Mode Selector
    modeTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const mode = tab.dataset.mode;
            modeTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            audio.playClick();
            game.setMode(mode);
            handleRestart();
        });
    });

    // Sound FX Toggle
    soundToggleBtn.addEventListener('click', () => {
        const isSoundOn = audio.toggle();
        soundIcon.textContent = isSoundOn ? '🔊' : '🔇';
        soundToggleBtn.title = isSoundOn ? 'Sound FX On' : 'Sound FX Muted';
        if (isSoundOn) audio.playClick();
    });

    // Lo-Fi Music Toggle
    musicToggleBtn.addEventListener('click', () => {
        const isMusicOn = audio.toggleMusic();
        musicIcon.textContent = isMusicOn ? '🎵' : '💤';
        musicToggleBtn.title = isMusicOn ? 'Ambient Music On' : 'Ambient Music Muted';
        musicToggleBtn.classList.toggle('active', isMusicOn);
    });

    // Theme Switcher
    themeSelectBtn.addEventListener('click', () => {
        audio.playClick();
        const themes = ['galaxy', 'cyberpunk', 'arcade'];
        const nextIndex = (themes.indexOf(currentTheme) + 1) % themes.length;
        currentTheme = themes[nextIndex];
        localStorage.setItem(STORAGE_THEME, currentTheme);
        applyTheme(currentTheme);
    });

    // Matrix Collapse Toggle
    if (matrixToggleBtn) {
        matrixToggleBtn.addEventListener('click', () => {
            audio.playClick();
            const isHidden = matrixWrap.classList.toggle('collapsed');
            matrixToggleBtn.setAttribute('aria-expanded', !isHidden);
            matrixToggleBtn.querySelector('.matrix-arrow').textContent = isHidden ? '▼' : '▲';
        });
    }

    // Clues / Power-Ups
    clueParityBtn.addEventListener('click', () => {
        if (clueParityBtn.disabled || game.status !== 'playing') return;
        audio.playClue();
        const clue = game.getParityHint();
        clueParityBtn.disabled = true;
        addCluePill(clue);
    });

    clueSumBtn.addEventListener('click', () => {
        if (clueSumBtn.disabled || game.status !== 'playing') return;
        audio.playClue();
        const clue = game.getSumDigitsHint();
        clueSumBtn.disabled = true;
        addCluePill(clue);
    });

    clueDivBtn.addEventListener('click', () => {
        if (clueDivBtn.disabled || game.status !== 'playing') return;
        audio.playClue();
        const clue = game.getDivisibilityHint();
        clueDivBtn.disabled = true;
        addCluePill(clue);
    });

    // Rules Modal
    if (rulesBtn && rulesModal && closeRulesBtn) {
        rulesBtn.addEventListener('click', () => {
            audio.playClick();
            rulesModal.classList.add('active');
        });
        closeRulesBtn.addEventListener('click', () => {
            audio.playClick();
            rulesModal.classList.remove('active');
        });
        rulesModal.addEventListener('click', (e) => {
            if (e.target === rulesModal) rulesModal.classList.remove('active');
        });
    }

    // Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModals();
        if ((e.key === 'r' || e.key === 'R') && (game.status === 'won' || game.status === 'lost')) {
            closeModals();
            handleRestart();
        }
    });

    // Guess Handler
    function handleGuess() {
        if (game.status === 'won' || game.status === 'lost') return;

        if (game.mode === 'blitz' && !blitzTimer) {
            startBlitzTimer();
        }

        const rawValue = guessInput.value;
        const result = game.makeGuess(rawValue);

        if (!result.success) {
            audio.playError();
            triggerShake(guessInput);
            showErrorFeedback(result.message);
            guessInput.focus();
            guessInput.select();
            return;
        }

        syncUIWithGameState();
        updateThermometer(result.proximity);

        if (result.resultType === 'TOO_HIGH') {
            audio.playTooHigh();
            showHintFeedback('TOO_HIGH', result.message, result.guess);
        } else if (result.resultType === 'TOO_LOW') {
            audio.playTooLow();
            showHintFeedback('TOO_LOW', result.message, result.guess);
        } else if (result.resultType === 'CORRECT') {
            audio.playWin();
            confetti.start(4500);
            stopBlitzTimer();
            showWinFeedback(result.message, result.attempts, result.guess);
            handleWin(result.attempts, result.guess, result.rank);
            return;
        }

        if (result.isGameOver && result.status === 'lost') {
            audio.playLose();
            stopBlitzTimer();
            handleLost(game.secretNumber);
            return;
        }

        guessInput.value = '';
        guessInput.focus();
    }

    function handleRestart() {
        confetti.stop();
        stopBlitzTimer();
        closeModals();
        game.startNewGame();

        guessInput.value = '';
        guessInput.disabled = false;
        guessBtn.disabled = false;

        clueParityBtn.disabled = false;
        clueSumBtn.disabled = false;
        clueDivBtn.disabled = false;
        activeCluesList.innerHTML = '';

        feedbackBox.className = 'feedback-box idle';
        feedbackIcon.textContent = '🎯';
        feedbackTitle.textContent = 'Make your first guess';
        feedbackMessage.textContent = 'Enter a number between 1 and 100 to start.';

        thermometerWrap.classList.remove('active');
        thermoPointer.style.left = '50%';
        thermoLabel.textContent = 'Thermometer: Standby';

        blitzSeconds = BLITZ_DURATION;
        timerValueEl.textContent = `${blitzSeconds}s`;
        timerBar.style.width = '100%';

        syncUIWithGameState();
        guessInput.focus();
    }

    function handleWin(attempts, secret, rank) {
        guessInput.disabled = true;
        guessBtn.disabled = true;

        winStreak++;
        localStorage.setItem(STORAGE_STREAK, winStreak);

        if (bestScore === null || attempts < bestScore) {
            bestScore = attempts;
            localStorage.setItem(STORAGE_BEST, bestScore);
        }

        updateStatsDisplay();

        setTimeout(() => {
            winAttemptsEl.textContent = attempts;
            winSecretEl.textContent = secret;
            winStreakCountEl.textContent = winStreak;

            if (rank) {
                winRankEmojiEl.textContent = rank.emoji;
                winRankTitleEl.textContent = rank.title;
                winRankBadgeEl.textContent = rank.badge;
                winRankDescEl.textContent = rank.desc;
            }

            winModal.classList.add('active');
            if (playAgainBtn) playAgainBtn.focus();
        }, 550);
    }

    function handleLost(secret) {
        guessInput.disabled = true;
        guessBtn.disabled = true;

        winStreak = 0;
        localStorage.setItem(STORAGE_STREAK, winStreak);
        updateStatsDisplay();

        feedbackBox.className = 'feedback-box error';
        feedbackIcon.textContent = '💀';
        feedbackTitle.textContent = 'Round Over!';
        feedbackMessage.textContent = `You ran out of attempts! The secret number was ${secret}.`;

        setTimeout(() => {
            lostSecretEl.textContent = secret;
            lostModal.classList.add('active');
            if (retryLostBtn) retryLostBtn.focus();
        }, 600);
    }

    function handleShareScore() {
        const state = game.getState();
        const rank = state.rank ? state.rank.title : 'Detective';
        const rankEmoji = state.rank ? state.rank.emoji : '🎯';

        let emojiGrid = '';
        state.history.slice(0, 7).reverse().forEach(item => {
            if (item.result === 'CORRECT') emojiGrid += '🟩';
            else if (item.result === 'TOO_HIGH') emojiGrid += '🟥';
            else emojiGrid += '🟦';
        });

        const shareText = `🎯 GuessIt Game Result!\nSecret Number: ${state.secretNumber}\nAttempts: ${state.attempts}\nRank: ${rankEmoji} ${rank}\nStreak: 🔥 ${winStreak}\nProgress: ${emojiGrid}\n\nCan you beat my score? Play GuessIt!`;

        if (navigator.clipboard) {
            navigator.clipboard.writeText(shareText).then(() => {
                showShareToast();
            }).catch(() => {
                prompt('Copy your score below:', shareText);
            });
        } else {
            prompt('Copy your score below:', shareText);
        }
    }

    function showShareToast() {
        if (!shareToast) return;
        shareToast.classList.add('show');
        setTimeout(() => {
            shareToast.classList.remove('show');
        }, 2500);
    }

    function closeModals() {
        if (winModal) winModal.classList.remove('active');
        if (lostModal) lostModal.classList.remove('active');
        if (rulesModal) rulesModal.classList.remove('active');
    }

    // Blitz Timer
    function startBlitzTimer() {
        stopBlitzTimer();
        blitzSeconds = BLITZ_DURATION;
        timerValueEl.textContent = `${blitzSeconds}s`;
        timerBar.style.width = '100%';

        blitzTimer = setInterval(() => {
            blitzSeconds--;
            timerValueEl.textContent = `${blitzSeconds}s`;
            const pct = (blitzSeconds / BLITZ_DURATION) * 100;
            timerBar.style.width = `${pct}%`;

            if (blitzSeconds <= 10) {
                timerBar.classList.add('urgent');
                audio.playTone(440, 'sine', 0.04, 0, 0.05);
            }

            if (blitzSeconds <= 0) {
                stopBlitzTimer();
                audio.playLose();
                game.status = 'lost';
                handleLost(game.secretNumber);
            }
        }, 1000);
    }

    function stopBlitzTimer() {
        if (blitzTimer) {
            clearInterval(blitzTimer);
            blitzTimer = null;
        }
        if (timerBar) timerBar.classList.remove('urgent');
    }

    // Sync UI
    function syncUIWithGameState() {
        const state = game.getState();

        attemptCountEl.textContent = state.attempts;

        if (state.mode === 'challenge') {
            livesContainer.classList.remove('hidden');
            renderLives(state.remainingAttempts, state.maxAttempts);
        } else {
            livesContainer.classList.add('hidden');
        }

        if (state.mode === 'blitz') {
            timerContainer.classList.remove('hidden');
        } else {
            timerContainer.classList.add('hidden');
        }

        const [currentMin, currentMax] = state.currentRange;
        rangeMinEl.textContent = currentMin;
        rangeMaxEl.textContent = currentMax;

        const minPercent = ((currentMin - 1) / 99) * 100;
        const maxPercent = ((100 - currentMax) / 99) * 100;
        rangeFill.style.left = `${minPercent}%`;
        rangeFill.style.right = `${maxPercent}%`;

        updateNumberMatrix(state);
        renderHistory(state.history);
    }

    function renderLives(remaining, max) {
        livesRow.innerHTML = '';
        for (let i = 0; i < max; i++) {
            const heart = document.createElement('span');
            heart.className = `life-heart ${i < remaining ? 'alive' : 'dead'}`;
            heart.textContent = i < remaining ? '❤️' : '🖤';
            livesRow.appendChild(heart);
        }
    }

    function updateThermometer(proximity) {
        if (!proximity) {
            thermometerWrap.classList.remove('active');
            return;
        }
        thermometerWrap.classList.add('active');
        thermoPointer.style.left = `${proximity.percent}%`;
        thermoLabel.textContent = `${proximity.emoji} ${proximity.label}`;
        audio.playProximity(proximity.level);
    }

    function addCluePill(clue) {
        const pill = document.createElement('div');
        pill.className = `clue-pill ${clue.type}`;
        pill.innerHTML = `<strong>${clue.title}:</strong> ${clue.text}`;
        activeCluesList.appendChild(pill);
    }

    function buildNumberMatrix() {
        matrixGrid.innerHTML = '';
        for (let i = 1; i <= 100; i++) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'matrix-cell';
            btn.id = `matrix-cell-${i}`;
            btn.textContent = i;
            btn.dataset.num = i;

            btn.addEventListener('click', () => {
                if (btn.disabled || game.status !== 'playing') return;
                guessInput.value = i;
                audio.playClick();
                handleGuess();
            });

            matrixGrid.appendChild(btn);
        }
    }

    function updateNumberMatrix(state) {
        const [curMin, curMax] = state.currentRange;
        const guessedSet = new Set(state.guessedNumbers);
        const historyMap = new Map();
        state.history.forEach(h => historyMap.set(h.guess, h.result));

        for (let i = 1; i <= 100; i++) {
            const cell = document.getElementById(`matrix-cell-${i}`);
            if (!cell) continue;

            cell.className = 'matrix-cell';

            if (guessedSet.has(i)) {
                const res = historyMap.get(i);
                cell.classList.add('guessed', res ? res.toLowerCase() : '');
                cell.disabled = true;
            } else if (i < curMin || i > curMax) {
                cell.classList.add('eliminated');
                cell.disabled = true;
            } else {
                cell.classList.add('candidate');
                cell.disabled = state.isGameOver;
            }
        }
    }

    function renderHistory(history) {
        if (!history || history.length === 0) {
            historySection.classList.add('hidden');
            historyList.innerHTML = '';
            return;
        }

        historySection.classList.remove('hidden');
        historyList.innerHTML = '';

        history.forEach(item => {
            const li = document.createElement('li');
            li.className = `history-item ${item.result.toLowerCase()}`;

            let badgeText = '';
            let badgeIcon = '';
            if (item.result === 'TOO_HIGH') {
                badgeText = 'Too High';
                badgeIcon = '⬇️';
            } else if (item.result === 'TOO_LOW') {
                badgeText = 'Too Low';
                badgeIcon = '⬆️';
            } else {
                badgeText = 'Correct!';
                badgeIcon = '🎯';
            }

            const tempTag = item.proximity ? `<span class="history-temp ${item.proximity.level}">${item.proximity.emoji}</span>` : '';

            li.innerHTML = `
                <div class="history-left">
                    <span class="history-attempt">#${item.attemptNumber}</span>
                    <span class="history-guess">${item.guess}</span>
                    ${tempTag}
                </div>
                <div class="history-right">
                    <span class="history-badge ${item.result.toLowerCase()}">${badgeIcon} ${badgeText}</span>
                </div>
            `;
            historyList.appendChild(li);
        });
    }

    function showErrorFeedback(message) {
        feedbackBox.className = 'feedback-box error';
        feedbackIcon.textContent = '⚠️';
        feedbackTitle.textContent = 'Invalid Input';
        feedbackMessage.textContent = message;
    }

    function showHintFeedback(type, message, guess) {
        feedbackBox.className = `feedback-box ${type === 'TOO_HIGH' ? 'too-high' : 'too-low'}`;
        feedbackIcon.textContent = type === 'TOO_HIGH' ? '📉' : '📈';
        feedbackTitle.textContent = type === 'TOO_HIGH' ? `Too High! (${guess})` : `Too Low! (${guess})`;
        feedbackMessage.textContent = message;
    }

    function showWinFeedback(message, attempts, secret) {
        feedbackBox.className = 'feedback-box correct';
        feedbackIcon.textContent = '🏆';
        feedbackTitle.textContent = `Correct! Secret was ${secret}`;
        feedbackMessage.textContent = message;
    }

    function updateStatsDisplay() {
        bestScoreEl.textContent = bestScore !== null ? bestScore : '-';
        winStreakEl.textContent = winStreak > 0 ? `🔥 ${winStreak}` : '0';
    }

    function applyTheme(theme) {
        document.body.classList.remove('theme-galaxy', 'theme-cyberpunk', 'theme-arcade');
        document.body.classList.add(`theme-${theme}`);
        bg.setTheme(theme);

        if (theme === 'galaxy') {
            themeIcon.textContent = '🌌';
            themeSelectBtn.title = 'Theme: Midnight Galaxy';
        } else if (theme === 'cyberpunk') {
            themeIcon.textContent = '⚡';
            themeSelectBtn.title = 'Theme: Cyberpunk Neon';
        } else if (theme === 'arcade') {
            themeIcon.textContent = '🕹️';
            themeSelectBtn.title = 'Theme: Retro Arcade';
        }
    }

    function triggerShake(element) {
        element.classList.remove('shake');
        void element.offsetWidth;
        element.classList.add('shake');
    }

    guessInput.focus();
});
