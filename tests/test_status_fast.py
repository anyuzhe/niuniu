from __future__ import annotations

import json
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest import mock

import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from collect import status_fast  # noqa: E402

PREV, DAY = "2026-10-15", "2026-10-16"
COLS = ["date", "code", "tradestatus", "isST", "fetch_ts"]


def status_rows(code, *pairs):
    return pd.DataFrame([[d, code, t, s, "2026-10-15T20:00:00+08:00"] for d, t, s in pairs], columns=COLS)


class FakeSession:
    def __init__(self, answers, calls):
        self.answers, self.calls = answers, calls

    def __call__(self, code):
        self.calls.append(code)
        answer = self.answers[code]
        if isinstance(answer, Exception):
            raise answer
        return pd.DataFrame([[d, code, t, s, "2026-10-17T05:00:00+08:00"] for d, t, s in answer], columns=COLS)

    def close(self):
        pass


class StatusFastTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.tmp = Path(tmp.name)
        self.root = self.tmp / "status"
        self.raw = self.tmp / "raw"
        self.root.mkdir()
        self.raw.mkdir()
        patch = mock.patch.object(status_fast.coverage, "DATA_ROOT", self.tmp)
        patch.start()
        self.addCleanup(patch.stop)
        patch = mock.patch.object(status_fast, "MIN_BARS", 2)
        patch.start()
        self.addCleanup(patch.stop)
        # sh.600001 trades, not ST; sh.600002 suspended today; sh.600003 ST yesterday;
        # sh.600004 has no bar today; sh.600005 lags a day behind
        self.add("sh.600001", [(PREV, "1", "0")], volume=1000)
        self.add("sh.600002", [(PREV, "1", "0")], volume=0)
        self.add("sh.600003", [(PREV, "1", "1")], volume=500)
        self.add("sh.600004", [(PREV, "1", "0")], volume=None)
        self.add("sh.600005", [("2026-10-14", "1", "0")], volume=300)

    def add(self, code, rows, volume):
        stem = code.replace(".", "_")
        status_rows(code, *rows).to_parquet(self.root / f"{stem}.parquet", index=False)
        days = [date(2026, 10, 15)] + ([date(2026, 10, 16)] if volume is not None else [])
        table = pa.table({"date": pa.array(days, pa.date32()), "code": [code] * len(days),
                          "volume": pa.array([10] * (len(days) - 1) + [volume] if volume is not None else [10],
                                             pa.int64())})
        pq.write_table(table, self.raw / f"{stem}.parquet")

    def read(self, code):
        return pd.read_parquet(self.root / (code.replace(".", "_") + ".parquet"))

    def plan(self, **kw):
        return status_fast.build_plan(self.root, date(2026, 10, 16), raw_dir=self.raw, names=kw.get("names"),
                                      names_info=kw.get("names_info"), snapshot=kw.get("snapshot"))

    def modes(self, plan):
        return {a["code"]: (a["mode"], a["reasons"]) for a in plan["actions"]}

    def test_plan_derives_what_the_bar_decides_and_asks_about_the_rest(self):
        plan = self.plan()
        self.assertEqual(self.modes(plan), {
            "sh.600001": ("derive", []), "sh.600002": ("derive", []),
            "sh.600003": ("query", ["st_yesterday"]), "sh.600004": ("query", ["no_bar"])})
        self.assertEqual(plan["lagging"], ["sh.600005"])
        self.assertEqual((plan["derive"], plan["query"]), (2, 2))
        derived = {a["code"]: (a["tradestatus"], a["isST"]) for a in plan["actions"] if a["mode"] == "derive"}
        self.assertEqual(derived, {"sh.600001": ("1", "0"), "sh.600002": ("0", "0")})

    def test_a_name_that_disagrees_with_the_carried_flag_is_asked(self):
        plan = self.plan(names={"sh.600001": True, "sh.600002": False, "sh.600003": True},
                         names_info={"path": "x", "sha256": "y", "count": 3})
        self.assertEqual(self.modes(plan)["sh.600001"], ("query", ["name_differs"]))
        self.assertEqual(self.modes(plan)["sh.600002"], ("derive", []))
        self.assertEqual(self.modes(plan)["sh.600003"], ("query", ["st_yesterday"]))  # name agrees, still asked

    def test_the_day_snapshot_settles_what_the_bar_cannot(self):
        snapshot = {"sh.600001": ("甲", "1"), "sh.600002": ("乙", "0"), "sh.600003": ("*ST丙", "1"), "sh.600004": ("丁", "0")}
        plan = self.plan(names={c: status_fast.name_flag(n) for c, (n, _) in snapshot.items()}, snapshot=snapshot)
        self.assertEqual({c: m for c, (m, _) in self.modes(plan).items()},
                         {"sh.600001": "derive", "sh.600002": "derive", "sh.600003": "snapshot", "sh.600004": "snapshot"})
        self.assertEqual((plan["derive"], plan["snapshot"], plan["query"]), (2, 2, 0))

        def no_session(*_):
            raise AssertionError("Baostock must not be asked")
        result = status_fast.apply(plan, throttle=0, session_factory=no_session)
        self.assertEqual(result["run_status"], "finished")
        self.assertEqual(tuple(self.read("sh.600003").iloc[-1][["date", "tradestatus", "isST"]]), (DAY, "1", "1"))
        self.assertEqual(tuple(self.read("sh.600004").iloc[-1][["date", "tradestatus", "isST"]]), (DAY, "0", "0"))
        prov = json.loads((self.root / "_receipts" / f"status-fast-provenance-{DAY}.json").read_text())
        self.assertEqual(prov["snapshot"], ["sh.600003", "sh.600004"])
        self.assertEqual(prov["derived"], ["sh.600001", "sh.600002", "sh.600003", "sh.600004"])  # reconciled weekly too

    def test_what_the_snapshot_leaves_open_is_still_asked(self):
        row = status_fast.snapshot_row
        self.assertEqual(row("*ST丙", "1", "1", 500), ("1", "1"))
        self.assertEqual(row("丁", "1", "0", None), ("1", "0"))  # resumed today, bar not in yet
        self.assertIsNone(row("元道退", "1", "1", 500))           # delisting period: Baostock drops isST
        self.assertIsNone(row("丙", "1", "1", 500))               # ST mark gone from the name
        self.assertIsNone(row("ST甲", "1", "0", 500))             # ST mark new in the name
        self.assertIsNone(row("*ST丙", "0", "1", 500))            # bar and snapshot disagree
        self.assertIsNone(row("*ST丙", "", "1", None))
        self.assertIsNone(row("", "1", "0", None))

    def test_a_snapshot_that_is_not_complete_is_not_used(self):
        snap = self.tmp / "provider=baostock" / "reference_snapshots" / f"snapshot={DAY}"
        snap.mkdir(parents=True)
        pd.DataFrame({"code": ["sh.600003"], "tradeStatus": ["1"], "code_name": ["*ST丙"]}).to_parquet(snap / "all_stock.parquet")
        for run_status, mode in (("completed_with_errors", "query"), ("completed", "snapshot")):
            (snap / "manifest.json").write_text(json.dumps({"run_status": run_status,
                                                            "results": [{"name": "all_stock", "status": "ok"}]}))
            plan = status_fast.build_plan(self.root, date(2026, 10, 16), raw_dir=self.raw, lake=self.tmp)
            self.assertEqual(self.modes(plan)["sh.600003"][0], mode)

    def test_a_rerun_adds_to_the_provenance_and_leaves_delisted_symbols_alone(self):
        self.add("sh.600009", [("2022-06-22", "1", "0")], volume=None)
        self.add("sh.600010", [("2022-06-22", "1", "0")], volume=None)
        answers = {"sh.600003": RuntimeError("blocked"), "sh.600004": [(DAY, "0", "0")]}
        status_fast.apply(self.plan(), throttle=0, session_factory=lambda *a: FakeSession(answers, []))
        again = self.plan()
        self.assertEqual(again["previous_day"], PREV)
        self.assertEqual([a["code"] for a in again["actions"]], ["sh.600003"])
        answers["sh.600003"] = [(DAY, "1", "1")]
        status_fast.apply(again, throttle=0, session_factory=lambda *a: FakeSession(answers, []))
        prov = json.loads((self.root / "_receipts" / f"status-fast-provenance-{DAY}.json").read_text())
        self.assertEqual((prov["derived"], prov["asked"], prov["failed"], prov["reconciled"]),
                         (["sh.600001", "sh.600002"], ["sh.600003", "sh.600004"], [], False))

    def test_name_marks(self):
        self.assertTrue(status_fast.name_flag("*ST联光"))
        self.assertTrue(status_fast.name_flag("元道退"))
        self.assertFalse(status_fast.name_flag("浦发银行"))

    def test_too_few_bars_means_the_day_is_not_in_yet(self):
        with mock.patch.object(status_fast, "MIN_BARS", 10), self.assertRaisesRegex(ValueError, "not complete"):
            self.plan()

    def test_a_day_that_is_already_filled_is_not_reported_as_incomplete(self):
        for code, volume in (("sh.600001", 1000), ("sh.600002", 0), ("sh.600003", 500)):
            self.add(code, [(PREV, "1", "0"), (DAY, "1" if volume else "0", "0")], volume=volume)
        with mock.patch.object(status_fast, "MIN_BARS", 3):
            plan = self.plan()
        self.assertEqual(plan["already_present"], 3)
        self.assertEqual(plan["bars_on_day"], 0)

    def test_apply_writes_derived_rows_and_asks_baostock_only_for_the_rest(self):
        plan = self.plan()
        calls = []
        answers = {"sh.600003": [(DAY, "1", "0")], "sh.600004": [(DAY, "0", "0")]}
        result = status_fast.apply(plan, throttle=0, session_factory=lambda *a: FakeSession(answers, calls))
        self.assertEqual(result["run_status"], "finished")
        self.assertEqual(sorted(calls), ["sh.600003", "sh.600004"])
        last = {c: tuple(self.read(c).iloc[-1][["date", "tradestatus", "isST"]]) for c in
                ("sh.600001", "sh.600002", "sh.600003", "sh.600004")}
        self.assertEqual(last, {"sh.600001": (DAY, "1", "0"), "sh.600002": (DAY, "0", "0"),
                                "sh.600003": (DAY, "1", "0"), "sh.600004": (DAY, "0", "0")})
        self.assertEqual(len(self.read("sh.600005")), 1)  # lagging symbol untouched
        backups = sorted(p.name for p in (self.tmp / "backups").glob("status-fast-*/*"))
        self.assertEqual(backups, ["sh_600003.parquet", "sh_600004.parquet"])  # only asked rows are backed up
        prov = json.loads((self.root / "_receipts" / f"status-fast-provenance-{DAY}.json").read_text())
        self.assertEqual((prov["derived"], prov["asked"], prov["failed"], prov["reconciled"]),
                         (["sh.600001", "sh.600002"], ["sh.600003", "sh.600004"], [], False))

    def test_a_failed_question_leaves_that_file_alone_and_fails_the_run(self):
        plan = self.plan()
        answers = {"sh.600003": RuntimeError("timeout"), "sh.600004": [(DAY, "1", "0")]}
        result = status_fast.apply(plan, throttle=0, session_factory=lambda *a: FakeSession(answers, []))
        self.assertEqual(result["run_status"], "finished_with_errors")
        self.assertEqual(len(self.read("sh.600003")), 1)
        prov = json.loads((self.root / "_receipts" / f"status-fast-provenance-{DAY}.json").read_text())
        self.assertEqual(prov["failed"], ["sh.600003"])

    def test_provider_without_the_day_is_never_replaced_by_a_guess(self):
        plan = self.plan()
        answers = {"sh.600003": [], "sh.600004": [(DAY, "1", "0")]}
        result = status_fast.apply(plan, throttle=0, session_factory=lambda *a: FakeSession(answers, []))
        self.assertEqual(result["run_status"], "finished_with_errors")
        self.assertEqual(len(self.read("sh.600003")), 1)

    def test_apply_refuses_a_second_run_unless_resuming_and_a_changed_file(self):
        plan = self.plan()
        answers = {"sh.600003": [(DAY, "1", "0")], "sh.600004": [(DAY, "1", "0")]}
        status_fast.apply(plan, throttle=0, session_factory=lambda *a: FakeSession(answers, []))
        with self.assertRaises(FileExistsError):
            status_fast.apply(plan, throttle=0, session_factory=lambda *a: FakeSession(answers, []))
        other = json.loads(json.dumps(plan))
        other["actions"][0]["parquet_sha256"] = "0" * 64
        with self.assertRaisesRegex(ValueError, "identity"):
            status_fast.apply(other, throttle=0, session_factory=lambda *a: FakeSession(answers, []))

    def test_resume_accepts_files_written_before_a_crash(self):
        plan = self.plan()
        answers = {"sh.600003": [(DAY, "1", "0")], "sh.600004": [(DAY, "1", "0")]}
        status_fast.apply(plan, throttle=0, session_factory=lambda *a: FakeSession(answers, []))
        receipt = self.root / "_receipts" / f"status-fast-{plan['plan_sha256'][:16]}.json"
        body = json.loads(receipt.read_text())
        body.update(run_status="running", results=[r for r in body["results"] if r["code"] != "sh.600001"])
        receipt.write_text(json.dumps(body))
        result = status_fast.apply(plan, throttle=0, resume_run=True,
                                   session_factory=lambda *a: FakeSession(answers, []))
        self.assertEqual(result["run_status"], "finished")
        self.assertEqual(len(self.read("sh.600001")), 2)  # not appended twice

    def run_day(self, truth_for_derived):
        plan = self.plan()
        answers = {"sh.600003": [(DAY, "1", "1")], "sh.600004": [(DAY, "1", "0")]}
        status_fast.apply(plan, throttle=0, session_factory=lambda *a: FakeSession(answers, []))
        return truth_for_derived

    def test_reconcile_fixes_a_derived_row_that_baostock_contradicts(self):
        self.run_day(None)
        plan = status_fast.build_reconcile_plan(self.root)
        self.assertEqual([a["code"] for a in plan["actions"]], ["sh.600001", "sh.600002"])
        # Baostock says sh.600001 turned ST that day; sh.600002 is as derived
        truth = {"sh.600001": [(DAY, "1", "1")], "sh.600002": [(DAY, "0", "0")]}
        result = status_fast.reconcile_apply(plan, throttle=0, session_factory=lambda *a: FakeSession(truth, []))
        self.assertEqual(result["run_status"], "finished")
        self.assertEqual([c["code"] for c in result["changed"]], ["sh.600001"])
        self.assertEqual(tuple(self.read("sh.600001").iloc[-1][["tradestatus", "isST"]]), ("1", "1"))
        self.assertEqual(tuple(self.read("sh.600001").iloc[0][["tradestatus", "isST"]]), ("1", "0"))  # other rows kept
        self.assertTrue(list((self.tmp / "backups").glob("status-reconcile-*/sh_600001.parquet")))
        prov = json.loads((self.root / "_receipts" / f"status-fast-provenance-{DAY}.json").read_text())
        self.assertTrue(prov["reconciled"])
        with self.assertRaisesRegex(ValueError, "nothing to reconcile"):
            status_fast.build_reconcile_plan(self.root)

    def test_reconcile_failure_keeps_the_days_open(self):
        self.run_day(None)
        plan = status_fast.build_reconcile_plan(self.root)
        truth = {"sh.600001": RuntimeError("timeout"), "sh.600002": [(DAY, "0", "0")]}
        result = status_fast.reconcile_apply(plan, throttle=0, session_factory=lambda *a: FakeSession(truth, []))
        self.assertEqual(result["run_status"], "finished_with_errors")
        self.assertFalse(json.loads((self.root / "_receipts" / f"status-fast-provenance-{DAY}.json").read_text())["reconciled"])

    def provenance(self, day=DAY):
        return json.loads((self.root / "_receipts" / f"status-fast-provenance-{day}.json").read_text())

    def test_reconcile_stops_when_the_login_is_lost_and_the_next_run_asks_only_for_the_rest(self):
        self.add("sh.600006", [(PREV, "1", "0")], volume=100)
        self.run_day(None)
        for error in ("RuntimeError: 10001001: 用户未登录", "RuntimeError: 10001011: 黑名单用户，请与管理员联系"):
            calls = []
            truth = {"sh.600001": [(DAY, "1", "1")], "sh.600002": RuntimeError(error), "sh.600006": RuntimeError(error)}
            plan = status_fast.build_reconcile_plan(self.root)
            result = status_fast.reconcile_apply(plan, throttle=0, session_factory=lambda *a: FakeSession(truth, calls))
            self.assertEqual(result["run_status"], "stopped")
            self.assertEqual(calls[-1], "sh.600002")                 # nothing asked after the login is gone
            self.assertFalse(self.provenance()["reconciled"])
            self.assertEqual(self.provenance()["reconciled_codes"], ["sh.600001"])
            self.root.joinpath("_receipts", f"status-reconcile-{plan['plan_sha256'][:16]}.json").unlink()
        self.assertEqual(calls, ["sh.600002"])                       # the second run did not start over
        self.assertEqual(tuple(self.read("sh.600001").iloc[-1][["tradestatus", "isST"]]), ("1", "1"))  # its fix is kept
        calls = []
        truth = {"sh.600002": [(DAY, "0", "0")], "sh.600006": [(DAY, "1", "0")]}
        result = status_fast.reconcile_apply(status_fast.build_reconcile_plan(self.root), throttle=0,
                                             session_factory=lambda *a: FakeSession(truth, calls))
        self.assertEqual((result["run_status"], calls, result["closed_days"]), ("finished", ["sh.600002", "sh.600006"], [DAY]))
        self.assertTrue(self.provenance()["reconciled"])

    def test_reconcile_stops_after_errors_in_a_row_but_not_for_a_day_the_provider_lacks(self):
        for i in range(10, 20):
            self.add(f"sh.6000{i}", [(PREV, "1", "0")], volume=100)
        self.run_day(None)
        codes = [a["code"] for a in status_fast.build_reconcile_plan(self.root)["actions"]]
        calls = []
        result = status_fast.reconcile_apply(status_fast.build_reconcile_plan(self.root), throttle=0,
                                             session_factory=lambda *a: FakeSession({c: [] for c in codes}, calls))
        self.assertEqual((result["run_status"], len(calls)), ("finished_with_errors", len(codes)))
        for receipt in (self.root / "_receipts").glob("status-reconcile-*"):
            receipt.unlink()
        calls = []
        slow = {c: TimeoutError("slow") for c in codes}
        result = status_fast.reconcile_apply(status_fast.build_reconcile_plan(self.root), throttle=0,
                                             session_factory=lambda *a: FakeSession(slow, calls))
        self.assertEqual((result["run_status"], len(calls), result["ok"]), ("stopped", status_fast.MAX_CONSECUTIVE_ERRORS, 0))

    def test_reconcile_asks_first_for_the_symbols_left_from_earlier_days(self):
        def write(day, derived, checked=()):
            path = self.root / "_receipts" / f"status-fast-provenance-{day}.json"
            path.parent.mkdir(exist_ok=True)
            path.write_text(json.dumps({"day": day, "reconciled": False, "derived": derived, "asked": [], "failed": [],
                                        "reconciled_codes": list(checked)}))
        write(PREV, ["sh.600001", "sh.600002", "sh.600003"], ["sh.600001"])
        write(DAY, ["sh.600001", "sh.600002", "sh.600003"])
        plan = status_fast.build_reconcile_plan(self.root)
        self.assertEqual([(a["code"], len(a["days"])) for a in plan["actions"]],
                         [("sh.600002", 2), ("sh.600003", 2), ("sh.600001", 1)])


if __name__ == "__main__":
    unittest.main()
