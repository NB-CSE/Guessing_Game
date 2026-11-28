const { describe, it } = require('node:test');
const assert = require('node:assert');
const GuessItGame = require('../src/gameEngine.js');

describe('GuessItGame - PRD Compliance Tests', () => {

    describe('FR-01: Random Number Generation', () => {
        it('should generate a secret number between 1 and 100 inclusive', () => {
            for (let i = 0; i < 100; i++) {
                const game = new GuessItGame();
                assert.ok(Number.isInteger(game.secretNumber), 'Secret number must be an integer');
                assert.ok(game.secretNumber >= 1, `Secret number ${game.secretNumber} must be >= 1`);
                assert.ok(game.secretNumber <= 100, `Secret number ${game.secretNumber} must be <= 100`);
            }
        });

        it('should keep the secret number unchanged throughout a game round', () => {
            const game = new GuessItGame({ secretNumber: 42 });
            const initialSecret = game.secretNumber;
            game.makeGuess(20);
            game.makeGuess(80);
            game.makeGuess(30);
            assert.strictEqual(game.secretNumber, initialSecret);
        });

        it('should generate a new secret number when game restarts', () => {
            const game = new GuessItGame();
            const secrets = new Set();
            for (let i = 0; i < 20; i++) {
                game.startNewGame();
                secrets.add(game.secretNumber);
            }
            // Over 20 rounds, it should generate more than 1 distinct number
            assert.ok(secrets.size > 1, 'Restarting should generate new random numbers');
        });
    });

    describe('FR-02 & FR-07: Input Validation', () => {
        it('should reject empty inputs and NOT increment attempt counter', () => {
            const game = new GuessItGame({ secretNumber: 50 });
            
            const emptyCases = ['', '   ', null, undefined];
            emptyCases.forEach(input => {
                const res = game.makeGuess(input);
                assert.strictEqual(res.success, false);
                assert.strictEqual(res.errorType, 'EMPTY_INPUT');
                assert.strictEqual(res.message, GuessItGame.MESSAGES.EMPTY_INPUT);
            });

            assert.strictEqual(game.attempts, 0, 'Attempt counter should remain 0');
        });

        it('should reject non-numeric inputs and NOT increment attempt counter', () => {
            const game = new GuessItGame({ secretNumber: 50 });
            
            const nonNumericCases = ['abc', '12abc', 'foo', '$$$', 'NaN'];
            nonNumericCases.forEach(input => {
                const res = game.makeGuess(input);
                assert.strictEqual(res.success, false);
                assert.strictEqual(res.errorType, 'NON_NUMERIC');
                assert.strictEqual(res.message, GuessItGame.MESSAGES.NON_NUMERIC);
            });

            assert.strictEqual(game.attempts, 0, 'Attempt counter should remain 0');
        });

        it('should reject decimal inputs and NOT increment attempt counter', () => {
            const game = new GuessItGame({ secretNumber: 50 });
            
            const decimalCases = ['45.5', '12.0', '99.99', '0.5'];
            decimalCases.forEach(input => {
                const res = game.makeGuess(input);
                assert.strictEqual(res.success, false);
                assert.strictEqual(res.errorType, 'DECIMAL');
                assert.strictEqual(res.message, GuessItGame.MESSAGES.DECIMAL);
            });

            assert.strictEqual(game.attempts, 0, 'Attempt counter should remain 0');
        });

        it('should reject numbers below 1 and NOT increment attempt counter', () => {
            const game = new GuessItGame({ secretNumber: 50 });
            
            const belowCases = ['0', '-1', '-100'];
            belowCases.forEach(input => {
                const res = game.makeGuess(input);
                assert.strictEqual(res.success, false);
                assert.strictEqual(res.errorType, 'BELOW_MIN');
                assert.strictEqual(res.message, GuessItGame.MESSAGES.BELOW_MIN);
            });

            assert.strictEqual(game.attempts, 0, 'Attempt counter should remain 0');
        });

        it('should reject numbers above 100 and NOT increment attempt counter', () => {
            const game = new GuessItGame({ secretNumber: 50 });
            
            const aboveCases = ['101', '150', '9999'];
            aboveCases.forEach(input => {
                const res = game.makeGuess(input);
                assert.strictEqual(res.success, false);
                assert.strictEqual(res.errorType, 'ABOVE_MAX');
                assert.strictEqual(res.message, GuessItGame.MESSAGES.ABOVE_MAX);
            });

            assert.strictEqual(game.attempts, 0, 'Attempt counter should remain 0');
        });

        it('should reject repeated guesses and NOT increment attempt counter', () => {
            const game = new GuessItGame({ secretNumber: 70 });
            
            // First valid guess
            const first = game.makeGuess(40);
            assert.strictEqual(first.success, true);
            assert.strictEqual(game.attempts, 1);

            // Repeat guess
            const repeated = game.makeGuess(40);
            assert.strictEqual(repeated.success, false);
            assert.strictEqual(repeated.errorType, 'REPEATED_GUESS');
            assert.ok(repeated.message.includes('already guessed 40'));
            assert.strictEqual(game.attempts, 1, 'Attempt counter must NOT increase on repeated guess');
        });
    });

    describe('FR-03: Guess Comparison & Hints', () => {
        it('should report "Too High! Try a smaller number." when guess > secret', () => {
            const game = new GuessItGame({ secretNumber: 50 });
            const res = game.makeGuess(75);
            
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.resultType, 'TOO_HIGH');
            assert.strictEqual(res.message, 'Too High! Try a smaller number.');
            assert.strictEqual(res.isGameOver, false);
            assert.strictEqual(game.attempts, 1);
        });

        it('should report "Too Low! Try a larger number." when guess < secret', () => {
            const game = new GuessItGame({ secretNumber: 50 });
            const res = game.makeGuess(25);
            
            assert.strictEqual(res.success, true);
            assert.strictEqual(res.resultType, 'TOO_LOW');
            assert.strictEqual(res.message, 'Too Low! Try a larger number.');
            assert.strictEqual(res.isGameOver, false);
            assert.strictEqual(game.attempts, 1);
        });

        it('should dynamically narrow target range after hints', () => {
            const game = new GuessItGame({ secretNumber: 65 });
            
            game.makeGuess(40); // Too low
            assert.deepStrictEqual(game.getState().currentRange, [41, 100]);

            game.makeGuess(80); // Too high
            assert.deepStrictEqual(game.getState().currentRange, [41, 79]);
        });
    });

    describe('FR-04: Attempt Tracking', () => {
        it('should initialize attempt counter to 0', () => {
            const game = new GuessItGame();
            assert.strictEqual(game.attempts, 0);
            assert.strictEqual(game.getState().attempts, 0);
        });

        it('should accurately count each valid guess and ignore invalid submissions', () => {
            const game = new GuessItGame({ secretNumber: 60 });
            
            game.makeGuess('invalid'); // error
            assert.strictEqual(game.attempts, 0);

            game.makeGuess(30); // valid 1
            assert.strictEqual(game.attempts, 1);

            game.makeGuess(150); // error out of bounds
            assert.strictEqual(game.attempts, 1);

            game.makeGuess(30); // repeated guess
            assert.strictEqual(game.attempts, 1);

            game.makeGuess(80); // valid 2
            assert.strictEqual(game.attempts, 2);

            game.makeGuess(60); // valid 3 (win)
            assert.strictEqual(game.attempts, 3);
        });
    });

    describe('FR-05: Winning Condition', () => {
        it('should recognize correct guess and complete game', () => {
            const game = new GuessItGame({ secretNumber: 65 });
            
            game.makeGuess(40);
            game.makeGuess(80);
            const winRes = game.makeGuess(65);

            assert.strictEqual(winRes.success, true);
            assert.strictEqual(winRes.isGameOver, true);
            assert.strictEqual(winRes.resultType, 'CORRECT');
            assert.strictEqual(game.status, 'won');
            assert.ok(winRes.message.includes('Congratulations!'));
            assert.ok(winRes.message.includes('3 attempts'));
        });

        it('should block further guesses once game is won', () => {
            const game = new GuessItGame({ secretNumber: 50 });
            game.makeGuess(50); // win
            assert.strictEqual(game.status, 'won');

            const postWinGuess = game.makeGuess(25);
            assert.strictEqual(postWinGuess.success, false);
            assert.strictEqual(postWinGuess.isGameOver, true);
            assert.ok(postWinGuess.message.includes('Game is already over'));
        });
    });

    describe('FR-06: Restart Game', () => {
        it('should reset attempts, history, and status when restarted', () => {
            const game = new GuessItGame({ secretNumber: 50 });
            game.makeGuess(20);
            game.makeGuess(50); // won in 2 attempts
            assert.strictEqual(game.attempts, 2);
            assert.strictEqual(game.status, 'won');

            // Restart game with new random or preset
            game.startNewGame(75);
            assert.strictEqual(game.attempts, 0);
            assert.strictEqual(game.status, 'playing');
            assert.strictEqual(game.history.length, 0);
            assert.strictEqual(game.guessedNumbers.size, 0);
            assert.deepStrictEqual(game.getState().currentRange, [1, 100]);
            assert.strictEqual(game.secretNumber, 75);
        });
    });
});
