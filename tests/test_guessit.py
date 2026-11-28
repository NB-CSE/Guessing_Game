import unittest
from guessit import GuessItGame


class TestGuessItGame(unittest.TestCase):

    def test_fr01_random_number_bounds(self):
        for _ in range(50):
            game = GuessItGame()
            self.assertGreaterEqual(game.secret_number, 1)
            self.assertLessEqual(game.secret_number, 100)

    def test_fr02_and_fr07_input_validation(self):
        game = GuessItGame(secret_number=50)

        # Empty
        res = game.make_guess("")
        self.assertFalse(res["success"])
        self.assertEqual(res["error_type"], "EMPTY")
        self.assertEqual(game.attempts, 0)

        # Non-numeric
        res = game.make_guess("abc")
        self.assertFalse(res["success"])
        self.assertEqual(res["error_type"], "NON_NUMERIC")
        self.assertEqual(game.attempts, 0)

        # Decimal
        res = game.make_guess("45.5")
        self.assertFalse(res["success"])
        self.assertEqual(res["error_type"], "DECIMAL")
        self.assertEqual(game.attempts, 0)

        # Below 1
        res = game.make_guess("0")
        self.assertFalse(res["success"])
        self.assertEqual(res["error_type"], "BELOW_MIN")
        self.assertEqual(game.attempts, 0)

        # Above 100
        res = game.make_guess("101")
        self.assertFalse(res["success"])
        self.assertEqual(res["error_type"], "ABOVE_MAX")
        self.assertEqual(game.attempts, 0)

        # Repeated guess
        game.make_guess("30")
        self.assertEqual(game.attempts, 1)
        res_repeat = game.make_guess("30")
        self.assertFalse(res_repeat["success"])
        self.assertEqual(res_repeat["error_type"], "REPEATED")
        self.assertEqual(game.attempts, 1)

    def test_fr03_hints_comparison(self):
        game = GuessItGame(secret_number=65)

        too_low = game.make_guess(40)
        self.assertEqual(too_low["result_type"], "TOO_LOW")
        self.assertEqual(too_low["message"], "Too Low! Try a larger number.")

        too_high = game.make_guess(80)
        self.assertEqual(too_high["result_type"], "TOO_HIGH")
        self.assertEqual(too_high["message"], "Too High! Try a smaller number.")

        win = game.make_guess(65)
        self.assertEqual(win["result_type"], "CORRECT")
        self.assertTrue(win["is_game_over"])
        self.assertEqual(game.attempts, 3)

    def test_fr06_restart(self):
        game = GuessItGame(secret_number=50)
        game.make_guess(50)
        self.assertTrue(game.is_won)

        game.start_new_game(new_preset=25)
        self.assertFalse(game.is_won)
        self.assertEqual(game.attempts, 0)
        self.assertEqual(game.secret_number, 25)


if __name__ == "__main__":
    unittest.main()
