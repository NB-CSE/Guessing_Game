"""
GuessIt – Number Guessing Game (Python Edition)
Compliant with PRD v1.0 specifications.
Ideal for beginner developers and students learning loops, conditionals, and validation.
"""

import random
import sys


class GuessItGame:
    MESSAGES = {
        "TOO_HIGH": "Too High! Try a smaller number.",
        "TOO_LOW": "Too Low! Try a larger number.",
        "EMPTY": "Please enter a number between 1 and 100.",
        "NON_NUMERIC": "Invalid input! Please enter a valid number.",
        "DECIMAL": "Decimal values are not allowed! Please enter a whole integer.",
        "BELOW_MIN": "Number too small! Please enter a number between 1 and 100.",
        "ABOVE_MAX": "Number too large! Please enter a number between 1 and 100.",
        "REPEATED": "You already guessed this number! Try a different one."
    }

    def __init__(self, min_val=1, max_val=100, secret_number=None):
        self.min_val = min_val
        self.max_val = max_val
        self.preset_secret = secret_number
        self.start_new_game()

    def start_new_game(self, new_preset=None):
        if new_preset is not None:
            self.preset_secret = new_preset
        self.secret_number = (
            self.preset_secret
            if self.preset_secret is not None
            else random.randint(self.min_val, self.max_val)
        )
        self.attempts = 0
        self.guessed_numbers = set()
        self.history = []
        self.is_won = False
        self.current_min = self.min_val
        self.current_max = self.max_val

    def validate_input(self, raw_input):
        if raw_input is None:
            return False, "EMPTY", self.MESSAGES["EMPTY"], None

        text = str(raw_input).strip()
        if not text:
            return False, "EMPTY", self.MESSAGES["EMPTY"], None

        # Check for decimals
        if "." in text or "," in text:
            return False, "DECIMAL", self.MESSAGES["DECIMAL"], None

        # Check for integer
        try:
            val = int(text)
        except ValueError:
            return False, "NON_NUMERIC", self.MESSAGES["NON_NUMERIC"], None

        # Check bounds
        if val < self.min_val:
            return False, "BELOW_MIN", self.MESSAGES["BELOW_MIN"], val
        if val > self.max_val:
            return False, "ABOVE_MAX", self.MESSAGES["ABOVE_MAX"], val

        # Check repeated guesses
        if val in self.guessed_numbers:
            return False, "REPEATED", f"You already guessed {val}! Try a different number.", val

        return True, None, None, val

    def make_guess(self, raw_input):
        if self.is_won:
            return {
                "success": False,
                "is_game_over": True,
                "message": "Game is already over! Start a new game."
            }

        is_valid, err_type, err_msg, val = self.validate_input(raw_input)
        if not is_valid:
            return {
                "success": False,
                "is_game_over": False,
                "error_type": err_type,
                "message": err_msg,
                "attempts": self.attempts
            }

        self.attempts += 1
        self.guessed_numbers.add(val)

        if val > self.secret_number:
            result_type = "TOO_HIGH"
            message = self.MESSAGES["TOO_HIGH"]
            if val <= self.current_max:
                self.current_max = val - 1
        elif val < self.secret_number:
            result_type = "TOO_LOW"
            message = self.MESSAGES["TOO_LOW"]
            if val >= self.current_min:
                self.current_min = val + 1
        else:
            result_type = "CORRECT"
            self.is_won = True
            attempt_str = "attempt" if self.attempts == 1 else "attempts"
            message = f"Congratulations! You guessed the secret number in {self.attempts} {attempt_str}!"

        self.history.append({
            "attempt": self.attempts,
            "guess": val,
            "result": result_type,
            "message": message
        })

        return {
            "success": True,
            "is_game_over": self.is_won,
            "result_type": result_type,
            "message": message,
            "attempts": self.attempts,
            "guess": val
        }


def play_cli():
    print("=" * 50)
    print("🎯 Welcome to GuessIt – Number Guessing Game (1 - 100)")
    print("=" * 50)

    game = GuessItGame()

    while True:
        print(f"\n[Target Window: {game.current_min} - {game.current_max}] | Current Attempts: {game.attempts}")
        user_input = input("Enter your guess (or 'q' to quit): ").strip()

        if user_input.lower() == 'q':
            print("Thanks for playing GuessIt! Goodbye 👋")
            break

        result = game.make_guess(user_input)

        if not result["success"]:
            print(f"⚠️  {result['message']}")
            continue

        if result["result_type"] == "TOO_HIGH":
            print(f"📉 {result['message']}")
        elif result["result_type"] == "TOO_LOW":
            print(f"📈 {result['message']}")
        elif result["result_type"] == "CORRECT":
            print(f"\n🎉 {result['message']}")
            play_again = input("\nWould you like to play again? (y/n): ").strip().lower()
            if play_again == 'y' or play_again == 'yes':
                game.start_new_game()
                print("\n🔄 Starting new game! Secret number has been reset.")
            else:
                print("Thanks for playing GuessIt! Goodbye 👋")
                break


if __name__ == "__main__":
    play_cli()
