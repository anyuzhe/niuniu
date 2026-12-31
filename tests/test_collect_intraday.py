"""Intraday recorder, board-constituents snapshot and background job runner (scripts/collect)."""
import json
import os
import signal
import sys
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest import mock
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from collect import job_runner, sector_constituents  # noqa: E402
from collect import sector_intraday_recorder as recorder  # noqa: E402

TZ = ZoneInfo("Asia/Shanghai")
DAY = "2026-09-28"


def at(clock):
    return datetime.fromisoformat(f"{DAY}T{clock}+08:00")


class SlotWindowTests(unittest.TestCase):
    def test_a_slot_is_only_taken_inside_its_window(self):
        morning = {"09:25", "10:00"}
        cases = [("09:25:10", set(), set(), [], []),
                 ("09:25:40", set(), set(), ["09:25"], []),
                 ("09:31:00", set(), set(), [], ["09:25"]),  # continuous trading has started
                 ("10:03:00", set(), {"09:25"}, ["10:00"], []),
                 ("10:06:00", {"09:25"}, set(), [], ["10:00"]),
                 ("12:30:00", morning, set(), ["11:30"], []),  # prices stand still over lunch
                 ("14:59:00", morning | {"11:30", "14:00"}, set(), ["14:57"], []),
                 ("15:10:00", morning | {"11:30", "14:00", "14:57"}, set(), ["15:00"], []),
                 ("15:21:00", morning | {"11:30", "14:00", "14:57"}, set(), [], ["15:00"])]
        for clock, done, missed, capture, lapsed in cases:
            self.assertEqual(recorder.slot_actions(at(clock), DAY, done, missed), (capture, lapsed), clock)

    def test_delay_and_missed_slots_are_receipted(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            rows = [{"symbol": "sh.600000", "last": 9.9, "status": "trading"}]
            with mock.patch("quantlab.data.stock_intraday.capture", return_value=(rows, {"requested": 1})), \
                    mock.patch("quantlab.data.stock_intraday.universe", return_value=["sh.600000"]):
                entry = recorder.stock_snapshot(root, None, "10:00", due=datetime.now(TZ).timestamp() - 42)
            self.assertEqual(entry["status"], "ok")
            self.assertGreaterEqual(entry["delay_seconds"], 42)
            missed = recorder.mark_missed(root, "09:25")
            self.assertIn("09:30", missed["reason"])
            receipt = root / recorder.STOCK_SNAPSHOTS / "_receipts" / f"{datetime.now(TZ).date()}.json"
            self.assertEqual([s["status"] for s in json.loads(receipt.read_text())["samples"]], ["ok", "missed"])


class RecorderLockTests(unittest.TestCase):
    def test_only_one_recorder_at_a_time(self):
        with tempfile.TemporaryDirectory() as tmp:
            first = recorder.hold_single_instance(Path(tmp))
            self.assertIsNotNone(first)
            self.assertIsNone(recorder.hold_single_instance(Path(tmp)))
            self.assertEqual(recorder.main(["--data-root", tmp, "--once"]), 1)  # leaves before any request
            first.close()
            again = recorder.hold_single_instance(Path(tmp))
            self.assertIsNotNone(again)
            again.close()


class ConstituentsRefreshTests(unittest.TestCase):
    def test_slices_until_complete_and_gives_up_after_five_failed_passes(self):
        asked = []
        results = iter([{"timed_out": True}, {"complete": True}])
        refresh = recorder.ConstituentsRefresh(Path("/unused"),
                                               run=lambda root, max_seconds: asked.append(max_seconds) or next(results))
        refresh.step(3)  # too little time left in the minute: nothing is asked
        for _ in range(3):
            refresh.step(40)
        self.assertEqual(asked, [40, 40])
        self.assertTrue(refresh.done)
        failing = recorder.ConstituentsRefresh(Path("/unused"),
                                               run=lambda root, max_seconds: {"timed_out": False, "failed": 3})
        for _ in range(7):
            failing.step(30)
        self.assertEqual((failing.done, failing.passes), (True, 5))
        broken = recorder.ConstituentsRefresh(Path("/unused"), run=mock.Mock(side_effect=RuntimeError("down")))
        for _ in range(7):
            broken.step(30)
        self.assertEqual(broken.run.call_count, 5)


class ConstituentsResumeTests(unittest.TestCase):
    class Client:
        def call(self, service, tool, args):
            if tool.endswith("ths_index_list"):
                return {"data": {"item": [{"thscode": f"88{i:04d}.TI", "name": f"B{i}"} for i in range(600)]}}
            return {"data": {"item": [{"thscode": "600000.SH", "name": "浦发银行"}]}}

    def test_a_line_cut_short_is_fetched_again(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(sector_constituents, "PACE", 0):
            root = Path(tmp)
            partial = root / "lake/bronze/provider=fuyao/sector_board_constituents/_partial" / f"{DAY}.jsonl"
            partial.parent.mkdir(parents=True)
            row = json.dumps({"board_code": "880000.TI", "board_name": "B0", "board_type": "concept",
                              "observed_at": "x", "status": "ok",
                              "members": [{"symbol": "sh.600000", "name": "浦发银行"}]}, ensure_ascii=False)
            partial.write_text(row + "\n" + row[:40])  # the process was killed in the middle of a line
            result = sector_constituents.run(root, max_seconds=60, client=self.Client(), today=DAY)
            self.assertTrue(result["complete"])
            self.assertEqual((result["rows"], result["skipped_partial_lines"]), (600, 1))
            lines = partial.read_text(encoding="utf-8").splitlines()
            self.assertEqual(lines[1], row[:40])  # left as found; new rows start on their own line
            self.assertTrue(all(json.loads(line) for line in lines[2:]))


class JobRunnerTests(unittest.TestCase):
    def setUp(self):
        handler = signal.getsignal(signal.SIGTERM)
        self.addCleanup(signal.signal, signal.SIGTERM, handler)  # Runner installs its own handler

    def runner(self, steps, state="queued"):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        run_dir = Path(tmp.name) / "catalog/jobs/runs/r1"
        run_dir.mkdir(parents=True)
        (run_dir / "plan.json").write_text(json.dumps({"job_id": "daily_close_update", "plan_id": "p" * 32,
                                                       "data_root": tmp.name, "steps": steps}))
        (run_dir / "state.json").write_text(json.dumps({"run_id": "r1", "job_id": "daily_close_update", "state": state,
                                                        "pid": None, "result": {"datasets": [], "seal": None}}))
        runner = job_runner.Runner(run_dir)
        self.addCleanup(runner.log_file.close)
        self.addCleanup(lambda: getattr(runner, "lock_handle", None) and runner.lock_handle.close())
        return runner, run_dir

    @staticmethod
    def step(kind, name):
        return {"name": name, "action": "fetch", "kind": kind, "dates": [DAY], "weight": 1}

    @staticmethod
    def state(run_dir):
        return json.loads((run_dir / "state.json").read_text())

    def test_an_incomplete_qfq_rebuild_fails_the_run_after_the_other_steps(self):
        runner, run_dir = self.runner([self.step("qfq", "前复权重建"), self.step("status_index", "刷新状态")])
        replies = {"plan": '{"plan_sha256": "abc", "codes": 3}', "apply": '{"complete": false, "total_done": 1, "codes": 3}'}
        runner.sh = lambda args, **_: replies.get(args[1], "")
        later = []
        runner.step_status_index = lambda step, share: later.append(step["kind"])
        self.assertEqual(runner.run(), 1)
        state = self.state(run_dir)
        self.assertEqual(state["state"], "failed")
        self.assertIn("前复权日线没有完成", state["error"])
        self.assertEqual(later, ["status_index"])  # the seal and status steps still ran
        qfq = next(d for d in state["result"]["datasets"] if d["dataset_id"] == "qfq_published_f24")
        self.assertTrue(qfq["failures"])

    def test_valuation_is_only_asked_for_weekly_and_reported_at_the_date_it_reaches(self):
        runner, run_dir = self.runner([self.step("fundamentals", "基本面与估值历史")])
        calls = []

        def sh(args, **_):
            calls.append(args)
            if "valuation" in args:
                return '{"done": 0, "failed": 0, "skipped": "fresh", "last_date": "2026-09-25"}'
            return '{"done": 1}'

        runner.sh = sh
        self.assertEqual(runner.run(), 0)
        valuation = next(a for a in calls if "valuation" in a)
        self.assertEqual(valuation[valuation.index("--min-age-days") + 1], "7")
        self.assertTrue(all("--min-age-days" not in a for a in calls if "valuation" not in a))
        datasets = {d["dataset_id"]: d for d in self.state(run_dir)["result"]["datasets"]}
        self.assertEqual(datasets["valuation_daily_v1"]["through"], "2026-09-25")
        self.assertEqual(datasets["valuation_daily_v1"]["failures"], [])
        self.assertEqual(datasets["share_capital"]["through"], DAY)

    def bars_runner(self, fail=()):
        runner, run_dir = self.runner([self.step("bars", "日状态、日K、5 分钟")])
        calls = []

        def sh(args, **_):
            calls.append(args)
            script = args[0].rsplit("/", 1)[-1]
            if script == "status_fast.py" and args[1] in fail:
                raise RuntimeError("exit 1")
            if script == "status_fast.py" and args[1] == "plan":
                return json.dumps({"day": DAY, "derive": 5000, "query": 200, "plan_sha256": "fast"})
            if script == "status_incremental.py" and "--plan-output" in args:
                return json.dumps({"actions": 0, "plan_sha256": "inc"})
            if script == "scan_gaps.py":
                Path(args[args.index("--json") + 1]).write_text(json.dumps({"actions": []}))
            return "{}"
        runner.sh = sh
        return runner, calls

    def test_daily_status_is_done_by_the_fast_path_after_the_daily_bar_exists(self):
        runner, calls = self.bars_runner()
        runner.step_bars(self.step("bars", "x"), (0, 3))
        names = [(c[0].rsplit("/", 1)[-1], c[1] if len(c) > 1 else "") for c in calls]
        first_bar = names.index(("daily_from_min1.py", "apply"))
        fast_plan = names.index(("status_fast.py", "plan"))
        fast_apply = names.index(("status_fast.py", "apply"))
        slow_plan = next(i for i, c in enumerate(calls) if c[0].endswith("status_incremental.py"))
        self.assertTrue(first_bar < fast_plan < fast_apply < slow_plan)   # the bar comes first; the slow path only mops up
        apply_args = calls[fast_apply]
        self.assertEqual(apply_args[apply_args.index("--approve-sha256") + 1], "fast")

    def test_daily_status_falls_back_to_the_symbol_by_symbol_path_when_the_fast_path_fails(self):
        runner, calls = self.bars_runner(fail=("apply",))
        runner.step_bars(self.step("bars", "x"), (0, 3))
        self.assertTrue(any(c[0].endswith("status_incremental.py") for c in calls))

    def test_weekly_reconcile_plans_applies_and_records_a_failure_without_stopping_the_run(self):
        runner, run_dir = self.runner([self.step("status_reconcile", "日状态对账")])
        seen = []

        def sh(args, **_):
            seen.append(args[1])
            if args[1] == "reconcile-plan":
                return json.dumps({"symbols": 5000, "days": ["a", "b"], "plan_sha256": "rec"})
            return json.dumps({"checked": 5000, "changed": 2})
        runner.sh = sh
        runner.step_status_reconcile(self.step("status_reconcile", "x"), (0, 1))
        self.assertEqual(seen, ["reconcile-plan", "reconcile-apply"])
        self.assertEqual(runner.deferred_errors, [])

        def broken(args, **_):
            if args[1] == "reconcile-apply":
                raise RuntimeError("exit 1")
            return json.dumps({"symbols": 1, "days": ["a"], "plan_sha256": "rec"})
        runner.sh = broken
        runner.step_status_reconcile(self.step("status_reconcile", "x"), (0, 1))
        self.assertTrue(runner.deferred_errors and "日状态对账失败" in runner.deferred_errors[0])

    def test_a_reconcile_cut_short_keeps_its_progress_and_does_not_fail_the_run(self):
        runner, run_dir = self.runner([self.step("status_reconcile", "日状态对账")])

        def sh(args, **_):
            if args[1] == "reconcile-plan":
                return json.dumps({"days": [DAY], "symbols": 5033, "plan_sha256": "rec"})
            return json.dumps({"run_status": "stopped", "checked": 1125, "ok": 1124, "remaining": 3909, "changed": 0,
                               "failed": 1, "stopped": "RuntimeError: 10001001: 用户未登录"})
        runner.sh = sh
        self.assertEqual(runner.run(), 0)
        self.assertEqual(self.state(run_dir)["state"], "succeeded")
        log = (run_dir / "log.txt").read_text(encoding="utf-8")
        self.assertIn("本次核对 1124 只", log)
        self.assertIn("还剩 3909 只", log)

    def test_an_incomplete_reference_snapshot_is_set_aside_and_fetched_again(self):
        runner, run_dir = self.runner([self.step("reference", "参考快照")])
        dest = Path(runner.data_root) / f"lake/bronze/provider=baostock/reference_snapshots/snapshot={DAY}"
        dest.mkdir(parents=True)
        (dest / "manifest.json").write_text(json.dumps({"run_status": "completed_with_errors"}))
        (run_dir / "plans").mkdir()
        (run_dir / "plans/reference.json").write_text(json.dumps({"plan_sha256": "abc"}))
        calls = []
        runner.sh = lambda args, **_: calls.append(args[0]) or ""
        runner.step_reference(self.step("reference", "参考快照"), (0, 1))
        self.assertFalse(dest.exists())
        self.assertTrue((run_dir / f"incomplete-reference-{DAY}/manifest.json").is_file())
        self.assertTrue(any(c.endswith("baostock_reference_snapshot.py") for c in calls))

    def test_a_complete_reference_snapshot_is_not_fetched_again(self):
        runner, run_dir = self.runner([self.step("reference", "参考快照")])
        dest = Path(runner.data_root) / f"lake/bronze/provider=baostock/reference_snapshots/snapshot={DAY}"
        dest.mkdir(parents=True)
        (dest / "manifest.json").write_text(json.dumps({"run_status": "completed"}))
        runner.sh = lambda args, **_: self.fail("complete snapshot must be reused")
        runner.step_reference(self.step("reference", "参考快照"), (0, 1))
        self.assertTrue(dest.exists())

    def test_pending_dividend_refresh_plans_and_applies_each_source_and_records_a_failure(self):
        runner, run_dir = self.runner([self.step("corp_actions", "待实施的分红方案")])
        deps = tempfile.TemporaryDirectory()
        self.addCleanup(deps.cleanup)
        runner.PYDEPS = Path(deps.name)
        before = runner.env["PYTHONPATH"]
        calls, paths = [], []

        def sh(args, **_):
            calls.append(args)
            paths.append(runner.env["PYTHONPATH"])
            dataset = args[args.index("--dataset") + 1]
            if "--apply" not in args:
                return '{"dataset": "%s", "symbols": 3, "plan_sha256": "abc"}' % dataset
            if dataset == "baostock-dividend":
                raise RuntimeError("子任务退出码 1：scripts/collect/corporate_actions_daily.py")
            return '{"run_status": "finished", "unchanged": 5, "updated": 2, "new": 1, "empty": 0, "failed": 0}'
        runner.sh = sh
        self.assertEqual(runner.run(), 1)
        self.assertEqual([("--apply" in c, c[c.index("--dataset") + 1]) for c in calls],
                         [(False, "ths-dividend"), (True, "ths-dividend"),
                          (False, "baostock-dividend"), (True, "baostock-dividend")])   # the failure does not stop the next source
        plan_call, apply_call = calls[0], calls[1]
        self.assertEqual(plan_call[plan_call.index("--subset") + 1], "pending")
        self.assertEqual(plan_call[plan_call.index("--observed-on") + 1], DAY)
        self.assertEqual(apply_call[apply_call.index("--approve-sha256") + 1], "abc")
        self.assertIn("--resume-run", apply_call)
        self.assertTrue(all(deps.name in p for p in paths))      # akshare is found in its own directory
        self.assertEqual(runner.env["PYTHONPATH"], before)       # and only for this step
        state = self.state(run_dir)
        self.assertEqual(state["state"], "failed")
        rows = {d["dataset_id"]: d for d in state["result"]["datasets"]}
        self.assertEqual(rows["corporate_actions_dividend_ths_v2"]["files_written"], 3)
        self.assertFalse(rows["corporate_actions_dividend_ths_v2"]["failures"])
        self.assertIn("刷新失败", rows["corporate_actions_dividend_baostock_v2"]["failures"][0])

    def test_pending_dividend_refresh_with_nothing_pending_applies_nothing(self):
        runner, run_dir = self.runner([self.step("corp_actions", "待实施的分红方案")])
        calls = []
        runner.sh = lambda args, **_: calls.append(args) or '{"dataset": "x", "symbols": 0, "plan_sha256": null}'
        self.assertEqual(runner.run(), 0)
        self.assertEqual(len(calls), 2)
        self.assertFalse(any("--apply" in c for c in calls))
        self.assertEqual(self.state(run_dir)["state"], "succeeded")

    def test_a_constituents_failure_is_recorded_and_the_update_goes_on(self):
        runner, run_dir = self.runner([self.step("constituents", "板块成分快照")])
        with mock.patch("collect.sector_constituents.run", side_effect=RuntimeError("board catalog looks incomplete")):
            self.assertEqual(runner.run(), 0)
        state = self.state(run_dir)
        self.assertEqual(state["state"], "succeeded")
        entry = next(d for d in state["result"]["datasets"] if d["dataset_id"] == "sector_board_constituents")
        self.assertIn("成分快照失败", entry["failures"][0])

    def test_the_runner_holds_its_lock_and_never_starts_a_cancelled_run(self):
        from quantlab.data.data_services import runner_alive
        runner, run_dir = self.runner([self.step("probe", "探针")])
        seen = []
        runner.step_probe = lambda step, share: seen.append(runner_alive(run_dir, self.state(run_dir)))
        self.assertEqual(runner.run(), 0)
        self.assertEqual(seen, [True])
        runner.lock_handle.close()  # the process has exited: a running state with a free lock reads as gone
        self.assertFalse(runner_alive(run_dir, {"state": "running", "pid": os.getpid()}))
        cancelled, cancelled_dir = self.runner([self.step("probe", "探针")], state="cancelled")
        cancelled.step_probe = mock.Mock()
        self.assertEqual(cancelled.run(), 1)
        cancelled.step_probe.assert_not_called()
        self.assertEqual(self.state(cancelled_dir)["state"], "cancelled")


if __name__ == "__main__":
    unittest.main()
