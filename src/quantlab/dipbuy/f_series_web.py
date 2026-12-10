"""F 系列只读条件目录及组合专项回测。仅附加到加密研究快照。"""
import json
import math
from hashlib import sha256
from datetime import date
from pathlib import Path

def verify_equity(key, row, window):
    dates = window["dates"]
    nav = row["equity"]
    if len(nav) != len(dates) or not all(math.isfinite(v) and v > 0 for v in nav):
        raise ValueError(f"{key} 日净值不完整")
    close = lambda a, b: math.isclose(a, b, rel_tol=1e-6, abs_tol=1e-7)
    previous = peak = 1.0
    drawdown = 0.0
    annual = {}
    for i, (day, value) in enumerate(zip(dates, nav)):
        peak = max(peak, value)
        drawdown = min(drawdown, value / peak - 1)
        year = day[:4]
        if i + 1 == len(nav) or dates[i+1][:4] != year:
            annual[year] = value / previous - 1
            previous = value
    span = (date.fromisoformat(dates[-1]) - date.fromisoformat(dates[0])).days / 365.25
    if (set(annual) != set(row["annual"]) or not close(row["cagr"],nav[-1] ** (1 / span) - 1)
            or not close(row["mdd"],drawdown)
            or any(not close(v,row["annual"][year]) for year,v in annual.items())):
        raise ValueError(f"{key} 年化、回撤或分年收益与每日净值不一致")


def reviewed_file(name, manifest):
    file = Path(__file__).with_name(name)
    raw = file.read_bytes()
    if sha256(raw).hexdigest() != manifest["sha256"][name]:
        raise ValueError(f"{name} 与回测发布清单不符")
    return json.loads(raw)


def release_manifest():
    return json.loads(Path(__file__).with_name("f_series_release.json").read_bytes())


def attach_catalog(snapshot):
    source = Path(__file__).resolve()
    guide = source.parents[3] / "docs" / "guide" / "f-series-conditions.json"
    catalog = json.loads(guide.read_bytes())
    manifest = release_manifest()
    accounts = reviewed_file("f_series_web_accounts.json", manifest)
    window = snapshot["site_comparison"]
    if (window["first"], window["last"], window["days"]) != (manifest["first"], manifest["last"], manifest["days"]):
        raise ValueError("F 系列研究账户与同窗区间不同")
    dates = window["dates"]
    if (len(dates) != window["days"] or dates != sorted(set(dates))
            or dates[0] != window["first"] or dates[-1] != window["last"]):
        raise ValueError("同窗交易日重复、缺失或错序")
    for key in window["rows"].keys() & accounts.keys():
        if window["rows"][key] != accounts[key]:
            raise ValueError(f"{key} 在同窗账户与专项账户中有不同结果")
    for key, row in {**window["rows"], **accounts}.items():
        verify_equity(key, row, window)
        if len(row["equity"]) != len(window["dates"]) or set(row["annual"]) != set(window["periods"]):
            raise ValueError(f"{key} 的净值或分年记录不完整")
    audit = reviewed_file("f73_skipped_trades.json", manifest)
    keys = {(row["day"], row["code"]) for row in audit["trades"]}
    if len(keys) != len(audit["trades"]) or len(keys) != manifest["skipped_count"] or any(d < dates[0] or d > dates[-1] for d, _ in keys):
        raise ValueError("F7-3 跳过交易记录不完整")
    if "recent_stock_trades.json" in manifest["sha256"]:
        trades = reviewed_file("recent_stock_trades.json", manifest)
        if (trades["first"],trades["last"]) != (window["first"],window["last"]):
            raise ValueError("最近操作与回测区间不一致")
        catalog["recentStockTrades"] = trades
    if "return_sources.json" in manifest["sha256"]:
        attribution = reviewed_file("return_sources.json", manifest)
        if (attribution["first"], attribution["last"], attribution["capital"]) != (window["first"], window["last"], window["capital"]):
            raise ValueError("收益来源与同窗账户的期限或本金不一致")
        actual = {**window["rows"], **accounts}
        for key, entry in attribution["accounts"].items():
            net = attribution["capital"] * (actual[key]["equity"][-1] - 1)
            if not all(math.isclose(value, net, rel_tol=1e-11, abs_tol=.05) for value in
                       (entry["net"], sum(part[1] for part in entry["parts"]))):
                raise ValueError(f"{key} 收益来源分项未与净值对平")
        catalog["returnSources"] = attribution
    catalog["skippedF73"] = audit
    catalog["accounts"] = accounts
    snapshot["f_catalog"] = catalog
