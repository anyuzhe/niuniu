import unittest

from quantlab.dipbuy.f_series_web import attach_catalog, reviewed_file, release_manifest, verify_equity


class EquityTests(unittest.TestCase):
    def setUp(self):
        self.window = {"dates": ["2024-01-02", "2024-12-31", "2025-01-02"]}
        self.row = {"equity": [1, 1.25, 1], "cagr": 0, "mdd": -.2, "annual": {"2024": .25, "2025": -.2}}

    def test_release_window_matches_each_account_and_skip(self):
        manifest = release_manifest()
        window = reviewed_file("site_comparison_web.json", manifest)
        snapshot = {"site_comparison": window}
        attach_catalog(snapshot)
        self.assertEqual(window["dates"][-1], manifest["last"])
        self.assertEqual(len(window["dates"]), manifest["days"])
        skipped = snapshot["f_catalog"]["skippedF73"]["trades"]
        self.assertEqual(len(skipped), manifest["skipped_count"])
        self.assertTrue(all(row["exit"] <= manifest["last"] for row in skipped))
        with self.assertRaises(ValueError):
            attach_catalog({"site_comparison": dict(window, days=window["days"] - 1)})

    def test_different_accounts_cannot_share_one_detail_page(self):
        manifest = release_manifest()
        window = reviewed_file("site_comparison_web.json", manifest)
        accounts = reviewed_file("f_series_web_accounts.json", manifest)
        key = next(iter(accounts))
        window["rows"][key] = dict(accounts[key], cagr=accounts[key]["cagr"] + .1)
        with self.assertRaisesRegex(ValueError, "有不同结果"):
            attach_catalog({"site_comparison": window})

    def test_matches_daily_values(self):
        verify_equity("账户", self.row, self.window)

    def test_rejects_plausible_but_wrong_metrics(self):
        for change in ({"mdd": 0}, {"cagr": .1}, {"annual": {"2024": .25, "2025": 0}}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                verify_equity("账户", {**self.row, **change}, self.window)
