/**
 * GuessIt - Game Engine
 * Core business logic, validation, game modes, proximity detection, and state management.
 * Compatible with Node.js and browser environments (UMD).
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.GuessItGame = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // Standard messages compliant with PRD
    const MESSAGES = {
        TOO_HIGH: "Too High! Try a smaller number.",
        TOO_LOW: "Too Low! Try a larger number.",
        EMPTY_INPUT: "Please enter a number between 1 and 100.",
        NON_NUMERIC: "Invalid input! Please enter a valid number.",
        DECIMAL: "Decimal values are not allowed! Please enter a whole integer.",
        BELOW_MIN: "Number too small! Please enter a number between 1 and 100.",
        ABOVE_MAX: "Number too large! Please enter a number between 1 and 100.",
        REPEATED_GUESS: "You already guessed this number! Try a different one."
    };

    class GuessItGame {
        /**
         * @param {Object} options
         * @param {number} [options.min=1] Minimum possible number
         * @param {number} [options.max=100] Maximum possible number
         * @param {number} [options.secretNumber] Optional fixed secret number (useful for testing)
         * @param {string} [options.mode='classic'] 'classic' | 'challenge' | 'blitz'
         * @param {number} [options.maxAttempts] Max attempts in challenge mode (default 7)
         */
        constructor(options = {}) {
            this.min = Number.isInteger(options.min) ? options.min : 1;
            this.max = Number.isInteger(options.max) ? options.max : 100;
            this.presetSecret = Number.isInteger(options.secretNumber) ? options.secretNumber : null;
            this.mode = options.mode || 'classic';
            this.maxAttempts = options.maxAttempts || (this.mode === 'challenge' ? 7 : Infinity);
            
            this.hintsUsed = {
                parity: false,
                sumDigits: false,
                divisibility: false
            };

            this.startNewGame();
        }

        /**
         * Generates a random integer between min and max (inclusive)
         * FR-01: Random Number Generation
         */
        generateRandomNumber() {
            if (this.presetSecret !== null) {
                return this.presetSecret;
            }
            return Math.floor(Math.random() * (this.max - this.min + 1)) + this.min;
        }

        /**
         * Sets game mode ('classic', 'challenge', 'blitz')
         */
        setMode(mode) {
            this.mode = mode;
            this.maxAttempts = mode === 'challenge' ? 7 : Infinity;
            return this.startNewGame();
        }

        /**
         * Starts a fresh game session
         * FR-06: Restart Game
         */
        startNewGame(newPresetSecret = null) {
            if (Number.isInteger(newPresetSecret)) {
                this.presetSecret = newPresetSecret;
            }
            this.secretNumber = this.generateRandomNumber();
            this.attempts = 0;
            this.history = [];
            this.guessedNumbers = new Set();
            this.status = 'playing'; // 'playing' | 'won' | 'lost'
            this.currentMin = this.min;
            this.currentMax = this.max;
            this.lastFeedback = null;
            this.hintsUsed = {
                parity: false,
                sumDigits: false,
                divisibility: false
            };
            return this.getState();
        }

        /**
         * Calculates proximity temperature between guess and secret
         */
        getProximity(guess) {
            const diff = Math.abs(guess - this.secretNumber);
            if (diff === 0) {
                return { level: 'correct', emoji: '🎯', label: 'Direct Hit!', diff: 0, percent: 100 };
            }
            if (diff <= 3) {
                return { level: 'burning', emoji: '🌋', label: 'Boiling Hot! (Within 3)', diff: diff, percent: 95 };
            }
            if (diff <= 8) {
                return { level: 'hot', emoji: '🔥', label: 'Very Hot! (Within 8)', diff: diff, percent: 80 };
            }
            if (diff <= 15) {
                return { level: 'warm', emoji: '🌤️', label: 'Warm (Within 15)', diff: diff, percent: 60 };
            }
            if (diff <= 25) {
                return { level: 'cool', emoji: '🧊', label: 'Cool (Within 25)', diff: diff, percent: 35 };
            }
            return { level: 'freezing', emoji: '❄️', label: 'Freezing Cold (> 25 away)', diff: diff, percent: 10 };
        }

        /**
         * Determines performance rank based on attempts taken
         */
        getRank(attempts) {
            if (attempts <= 2) {
                return { title: 'Mind Reader', emoji: '🧙‍♂️', badge: 'LEGENDARY', desc: 'Astonishing supernatural luck & intuition!' };
            }
            if (attempts <= 4) {
                return { title: 'Master Detective', emoji: '🕵️‍♂️', badge: 'EXPERT', desc: 'Flawless deduction skills!' };
            }
            if (attempts <= 7) {
                return { title: 'Binary Search Wizard', emoji: '⚡', badge: 'OPTIMAL', desc: 'Solved within mathematical binary search limit!' };
            }
            return { title: 'Persistent Strategist', emoji: '🛡️', badge: 'VICTORIOUS', desc: 'Resilience and determination solved the mystery!' };
        }

        /**
         * Generates bonus hint: Parity (Even or Odd)
         */
        getParityHint() {
            this.hintsUsed.parity = true;
            const isEven = this.secretNumber % 2 === 0;
            return {
                type: 'parity',
                title: 'Parity Clue',
                text: `The secret number is ${isEven ? 'EVEN 🔵' : 'ODD 🔴'}.`
            };
        }

        /**
         * Generates bonus hint: Sum of Digits
         */
        getSumDigitsHint() {
            this.hintsUsed.sumDigits = true;
            const sum = String(this.secretNumber)
                .split('')
                .reduce((acc, digit) => acc + parseInt(digit, 10), 0);
            return {
                type: 'sumDigits',
                title: 'Sum of Digits Clue',
                text: `The sum of the secret number's digits is ${sum}.`
            };
        }

        /**
         * Generates bonus hint: Divisibility
         */
        getDivisibilityHint() {
            this.hintsUsed.divisibility = true;
            const num = this.secretNumber;
            let divisors = [];
            [10, 5, 3, 2].forEach(d => {
                if (num % d === 0) divisors.push(d);
            });
            let text = divisors.length > 0
                ? `The secret number is divisible by ${divisors.join(', ')}.`
                : 'The secret number is not divisible by 2, 3, 5, or 10 (likely Prime!).';
            return {
                type: 'divisibility',
                title: 'Divisibility Clue',
                text: text
            };
        }

        /**
         * Validates user input according to FR-02 and FR-07
         */
        validateInput(rawInput) {
            if (rawInput === null || rawInput === undefined || String(rawInput).trim() === '') {
                return {
                    isValid: false,
                    errorType: 'EMPTY_INPUT',
                    message: MESSAGES.EMPTY_INPUT,
                    value: null
                };
            }

            const strInput = String(rawInput).trim();

            if (!/^[-+]?\d*\.?\d+$/.test(strInput)) {
                return {
                    isValid: false,
                    errorType: 'NON_NUMERIC',
                    message: MESSAGES.NON_NUMERIC,
                    value: null
                };
            }

            if (strInput.includes('.') || strInput.includes(',')) {
                return {
                    isValid: false,
                    errorType: 'DECIMAL',
                    message: MESSAGES.DECIMAL,
                    value: null
                };
            }

            const num = Number(strInput);

            if (!Number.isFinite(num)) {
                return {
                    isValid: false,
                    errorType: 'NON_NUMERIC',
                    message: MESSAGES.NON_NUMERIC,
                    value: null
                };
            }

            if (num < this.min) {
                return {
                    isValid: false,
                    errorType: 'BELOW_MIN',
                    message: MESSAGES.BELOW_MIN,
                    value: num
                };
            }

            if (num > this.max) {
                return {
                    isValid: false,
                    errorType: 'ABOVE_MAX',
                    message: MESSAGES.ABOVE_MAX,
                    value: num
                };
            }

            if (this.guessedNumbers.has(num)) {
                return {
                    isValid: false,
                    errorType: 'REPEATED_GUESS',
                    message: `You already guessed ${num}! Try a different number.`,
                    value: num
                };
            }

            return {
                isValid: true,
                errorType: null,
                message: null,
                value: num
            };
        }

        /**
         * Processes a player's guess
         * FR-02, FR-03, FR-04, FR-05, FR-07
         */
        makeGuess(rawInput) {
            if (this.status === 'won') {
                return {
                    success: false,
                    isGameOver: true,
                    message: "Game is already over! Click 'Play Again' to start a new round.",
                    state: this.getState()
                };
            }

            if (this.status === 'lost') {
                return {
                    success: false,
                    isGameOver: true,
                    message: `Round lost! You used all attempts. The secret number was ${this.secretNumber}.`,
                    state: this.getState()
                };
            }

            const validation = this.validateInput(rawInput);

            if (!validation.isValid) {
                this.lastFeedback = {
                    type: 'error',
                    errorType: validation.errorType,
                    message: validation.message,
                    guess: validation.value
                };

                return {
                    success: false,
                    isGameOver: false,
                    errorType: validation.errorType,
                    message: validation.message,
                    state: this.getState()
                };
            }

            const guess = validation.value;

            this.attempts += 1;
            this.guessedNumbers.add(guess);

            const proximity = this.getProximity(guess);

            let resultType = '';
            let message = '';
            let hint = '';

            if (guess > this.secretNumber) {
                resultType = 'TOO_HIGH';
                message = MESSAGES.TOO_HIGH;
                hint = 'smaller';
                if (guess <= this.currentMax) {
                    this.currentMax = guess - 1;
                }
            } else if (guess < this.secretNumber) {
                resultType = 'TOO_LOW';
                message = MESSAGES.TOO_LOW;
                hint = 'larger';
                if (guess >= this.currentMin) {
                    this.currentMin = guess + 1;
                }
            } else {
                resultType = 'CORRECT';
                this.status = 'won';
                this.currentMin = guess;
                this.currentMax = guess;
                const attemptWord = this.attempts === 1 ? 'attempt' : 'attempts';
                message = `Congratulations! You guessed the secret number in ${this.attempts} ${attemptWord}!`;
            }

            if (this.status !== 'won' && this.mode === 'challenge' && this.attempts >= this.maxAttempts) {
                this.status = 'lost';
            }

            const attemptRecord = {
                attemptNumber: this.attempts,
                guess: guess,
                result: resultType,
                message: message,
                proximity: proximity,
                currentRange: [this.currentMin, this.currentMax],
                timestamp: Date.now()
            };

            this.history.unshift(attemptRecord);
            this.lastFeedback = {
                type: resultType === 'CORRECT' ? 'success' : (this.status === 'lost' ? 'lost' : 'hint'),
                resultType: resultType,
                message: this.status === 'lost' 
                    ? `Out of attempts! The secret number was ${this.secretNumber}.` 
                    : message,
                guess: guess,
                proximity: proximity,
                attemptNumber: this.attempts
            };

            const isGameOver = this.status === 'won' || this.status === 'lost';

            return {
                success: true,
                isGameOver: isGameOver,
                status: this.status,
                resultType: resultType,
                message: this.lastFeedback.message,
                hint: hint,
                guess: guess,
                proximity: proximity,
                attempts: this.attempts,
                remainingAttempts: this.maxAttempts === Infinity ? null : Math.max(0, this.maxAttempts - this.attempts),
                rank: this.status === 'won' ? this.getRank(this.attempts) : null,
                state: this.getState()
            };
        }

        getState() {
            return {
                status: this.status,
                isGameOver: this.status === 'won' || this.status === 'lost',
                mode: this.mode,
                attempts: this.attempts,
                maxAttempts: this.maxAttempts,
                remainingAttempts: this.maxAttempts === Infinity ? null : Math.max(0, this.maxAttempts - this.attempts),
                history: [...this.history],
                guessedNumbers: Array.from(this.guessedNumbers),
                min: this.min,
                max: this.max,
                currentRange: [this.currentMin, this.currentMax],
                lastFeedback: this.lastFeedback ? { ...this.lastFeedback } : null,
                rank: this.status === 'won' ? this.getRank(this.attempts) : null,
                secretNumber: (this.status === 'won' || this.status === 'lost') ? this.secretNumber : null
            };
        }
    }

    GuessItGame.MESSAGES = MESSAGES;

    return GuessItGame;
}));
