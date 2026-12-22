"""手机版快照：加密往返、口令与配置校验、快照拼装、前向/持仓视图、推送参数检查。全部用合成数据，不连服务器。"""
import json
import os
import stat
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest import mock

sys.path.insert(0, os.path.dirname(__file__))

import numpy as np

from quantlab.dipbuy import engine, fusion, mobile_export as me, portfolio, tracker
from test_dipbuy import cfg, make_panel
from test_dipbuy_fusion import scripted
from test_dipbuy_portfolio import day, fixture

SH = timezone(timedelta(hours=8))
PASS = 'abcd-efgh-jkmn-pqrs'


class CryptoTests(unittest.TestCase):
    snap = dict(format=me.SNAPSHOT_FORMAT, generated_at='2026-10-09T20:00:00+08:00', data_date='2026-10-09', note='持仓 600000 × 1000')

    def test_roundtrip_and_nothing_readable_in_envelope(self):
        env = me.encrypt_snapshot(self.snap, PASS, iterations=1000)
        self.assertEqual(env['format'], me.ENVELOPE_FORMAT)
        self.assertEqual(me.decrypt_envelope(env, PASS), self.snap)
        text = json.dumps(env)
        self.assertNotIn('600000', text)
        self.assertNotIn('持仓', text)
        self.assertEqual(env['data_date'], '2026-10-09')          # 只有日期明文，页面用它显示“数据截至”

    def test_wrong_passphrase_and_tampering_fail(self):
        env = me.encrypt_snapshot(self.snap, PASS, iterations=1000)
        with self.assertRaisesRegex(ValueError, '口令不对'):
            me.decrypt_envelope(env, PASS + 'x')
        bad = dict(env, ct=env['ct'][:-6] + ('AAAAAA' if not env['ct'].endswith('AAAAAA') else 'BBBBBB'))
        with self.assertRaises(ValueError):
            me.decrypt_envelope(bad, PASS)
        with self.assertRaises(ValueError):
            me.decrypt_envelope(dict(env, format='other'), PASS)

    def test_each_encryption_uses_fresh_salt_and_iv(self):
        a, b = me.encrypt_snapshot(self.snap, PASS, iterations=1000), me.encrypt_snapshot(self.snap, PASS, iterations=1000)
        self.assertNotEqual((a['salt'], a['iv'], a['ct']), (b['salt'], b['iv'], b['ct']))

    def test_compressed_envelope_roundtrip_and_size(self):
        snap = dict(self.snap, rows=[dict(code='sh.600000', name='合成样本', price=i % 7) for i in range(3000)])
        small = me.encrypt_snapshot(snap, PASS, iterations=1000, compress=True)
        plain = me.encrypt_snapshot(snap, PASS, iterations=1000)
        self.assertEqual((small['zip'], small['format']), ('gzip', me.ENVELOPE_FORMAT))
        self.assertNotIn('zip', plain)                              # 默认输出与旧版逐字段相同
        self.assertEqual(me.decrypt_envelope(small, PASS), snap)
        self.assertLess(len(small['ct']) * 5, len(plain['ct']))
        with self.assertRaisesRegex(ValueError, '不是手机快照'):
            me.decrypt_envelope(dict(small, zip='other'), PASS)
        with self.assertRaisesRegex(ValueError, '口令不对'):
            me.decrypt_envelope(small, PASS + 'x')

    def test_short_passphrase_refused(self):
        with self.assertRaises(ValueError):
            me.encrypt_snapshot(self.snap, 'short')


class ConfigTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.out = Path(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def test_config_roundtrip_and_validation(self):
        self.assertIsNone(me.load_config(self.out))
        me.save_config(self.out, host='root@1.2.3.4', remote_dir='/www/wwwroot/x.example.com/', url='https://x.example.com')
        cfg_ = me.load_config(self.out)
        self.assertEqual((cfg_['host'], cfg_['remote_dir'], cfg_['enabled']), ('root@1.2.3.4', '/www/wwwroot/x.example.com', True))
        for kw in (dict(host='a b', remote_dir='/x'), dict(host='h;rm', remote_dir='/x'), dict(host='h', remote_dir='x'),
                   dict(host='h', remote_dir='/a b'), dict(host='h', remote_dir='/a/../b'), dict(host='h', remote_dir="/a'b")):
            with self.assertRaises(ValueError):
                me.save_config(self.out, **kw)

    def test_passphrase_is_private_and_generated_when_missing(self):
        self.assertIsNone(me.load_passphrase(self.out))
        generated = me.set_passphrase(self.out)
        self.assertEqual(me.load_passphrase(self.out), generated)
        self.assertGreaterEqual(len(generated), me.MIN_PASSPHRASE)
        mode = stat.S_IMODE(os.stat(self.out / '_home' / 'mobile_passphrase').st_mode)
        self.assertEqual(mode, 0o600)
        self.assertNotEqual(me.set_passphrase(self.out), generated)
        with self.assertRaises(ValueError):
            me.set_passphrase(self.out, 'short')

    def test_environment_passphrase_wins(self):
        me.set_passphrase(self.out, PASS)
        with mock.patch.dict(os.environ, {'NIUNIU_MOBILE_PASSPHRASE': 'from-the-environment'}):
            self.assertEqual(me.load_passphrase(self.out), 'from-the-environment')


class CleanTests(unittest.TestCase):
    def test_clean_makes_plain_json(self):
        raw = {'a': np.float32(1.5), 'b': np.int64(3), 'c': np.bool_(True), 'd': float('nan'), 'e': [np.float64('inf'), (1, 2)],
               'f': np.array([1.0, np.nan]), 'g': None}
        out = me._clean(raw)
        self.assertEqual(out, {'a': 1.5, 'b': 3, 'c': True, 'd': None, 'e': [None, [1, 2]], 'f': [1.0, None], 'g': None})
        json.dumps(out, allow_nan=False)

    def test_trim_keeps_head_and_total(self):
        out = me._trim({'picks': list(range(100)), 'small': [1, 2], 'x': 1})
        self.assertEqual(len(out['picks']), me.MAX_LIST)
        self.assertEqual(out['picks_total'], 100)
        self.assertNotIn('small_total', out)

    def test_curve_downsamples_and_keeps_last_point(self):
        dates = [f'd{i}' for i in range(1000)]
        eq = [1 + i / 1000 for i in range(1000)]
        c = me._curve(dates, eq)
        self.assertLessEqual(len(c['dates']), me.MAX_CURVE + 1)
        self.assertEqual(c['dates'][-1], 'd999')
        self.assertEqual(len(c['dates']), len(c['equity']))
        short = me._curve(['a', 'b'], [1.0, None])
        self.assertEqual(short, dict(dates=['a', 'b'], equity=[1.0, None]))


class ViewTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.out = Path(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def test_holdings_view_has_a_plan_per_variant(self):
        panel, inp = fixture()
        names = {str(c): f'股{i}' for i, c in enumerate(panel.codes)}
        portfolio.add_holding(self.out, code='600000', shares=1000, entry_date=day(panel, 3), cost=9.5, sleeve='A')
        portfolio.set_equity(self.out, 50.0)
        with mock.patch.object(fusion, 'build_inputs', lambda p, c, cls: inp):
            view = me._holdings_view(self.out, panel, None, names, datetime.fromisoformat(panel.last_date).date())
        json.dumps(view, allow_nan=False)
        self.assertEqual(view['equity_wan'], 50.0)
        self.assertEqual(view['n_holdings'], 1)
        self.assertEqual(list(view['plans']), ['D', 'D1', 'D2', 'D3', 'D4', 'F1', 'F2'])
        self.assertEqual(view['holdings'][0]['code'], 'sh.600000')
        d = view['plans']['D']
        self.assertTrue(d['gate_open'])
        self.assertTrue(d['buys'])
        self.assertIn('plan_day', d)
        self.assertFalse(d['stale'])
        self.assertNotIn('holdings', d)               # 持仓明细只放一份，不重复五遍
        f1, f2, d4 = view['plans']['F1'], view['plans']['F2'], view['plans']['D4']
        self.assertEqual(f1['f'], dict(w_e6=0.3, w_d4=0.7, e6_amount=150000.0, d4_amount=350000.0))   # D4 那份 = 50 万 × 70%
        self.assertEqual(f2['f']['d4_amount'], 250000.0)
        self.assertIn('D4 那份', f1['notes'][0])
        self.assertTrue(f1['buys'])
        self.assertLessEqual(sum(r['amount'] for r in f1['buys']), sum(r['amount'] for r in d4['buys']) + 1)
        self.assertNotIn('f', d4)

    def test_holdings_view_survives_one_variant_failing(self):
        panel, inp = fixture()
        calls = []

        def build(p, c, cls):
            calls.append(c.variant)
            if c.variant == 'D2':
                raise ValueError('boom')
            return inp
        with mock.patch.object(fusion, 'build_inputs', build):
            view = me._holdings_view(self.out, panel, None, {}, datetime.now(SH).date())
        self.assertIn('boom', view['plans']['D2']['error'])
        self.assertNotIn('error', view['plans']['D'])

    def test_market_signal_view_and_fusion_error_isolated(self):
        panel = make_panel(np.full((60, 8), 10.0))
        sig = me._signal_view('market', panel, None, {}, 400000.0)
        self.assertEqual(sig['date'], str(panel.dates[-1]))
        self.assertFalse(sig['gate_open'])
        err = me._signal_view('fusion', panel, None, {}, 400000.0)          # 没有行业分类，只这一本出错
        self.assertIn('error', err)
        json.dumps(sig, allow_nan=False)

    def test_forward_view_with_records_and_curve(self):
        panel = make_panel(np.full((60, 8), 10.0))
        c = cfg(positions=3)
        market, cand = engine.compute_features(panel)
        market.z[:] = -2.0
        cand.e6[:] = False
        cand.e6[-1, :6] = True
        cand.ret20[-1, :6] = np.linspace(-0.3, -0.1, 6)
        sig = engine.latest_signal(panel, market, cand, c)
        tracker.record_signal(self.out, sig, c)
        first = me._forward_view(self.out, panel, None, 'market')
        self.assertEqual(len(first['records']), 1)
        self.assertEqual(first['records'][0]['signal_date'], str(panel.dates[-1]))
        self.assertNotIn('portfolio', first)                                   # 记录日就是最新一天
        longer = make_panel(np.vstack([np.full((60, 8), 10.0), np.full((30, 8), 10.0)]))
        view = me._forward_view(self.out, longer, None, 'market')
        json.dumps(view, allow_nan=False)
        self.assertEqual(len(view['portfolio']['curve']['dates']), 31)
        self.assertEqual(view['start_date'], str(panel.dates[-1]))
        self.assertIn('summary', view)

    def test_forward_view_error_is_contained(self):
        with mock.patch.object(tracker, 'settle_ledger', side_effect=RuntimeError('x')):
            self.assertEqual(me._forward_view(self.out, None, None, 'market'), {'error': 'RuntimeError: x'})


def e6_doc(n_signals=3, **kw):
    sig = [dict(rule='E6b' if i % 2 else 'E6', date=f'2026-10-{20 - i // 3:02d}', code=f'sz.0030{i:02d}', name=f'股{i}', streak_y=3, gap=-1.0,
                status='持有中（按收盘盯市）' if i in (1, n_signals - 1) else '已卖出', ret=1.5) for i in range(n_signals)]
    doc = dict(format=me.E6_FORMAT, generated_at='2026-10-20T19:01:00+08:00', data_date='2026-10-20', fwd_start='2026-10-20',
               summary=[dict(rule='E6', n_days=1, n_done=0, n_closed=0, closed_mean=None)], signals=sig, n_signals=len(sig),
               next=dict(day='2026-10-20', max_board=4, e6b=[dict(code='sz.003029', name='吉大正元', board=4)], top=[], error=None))
    doc.update(kw)
    return doc


class E6ViewTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.p = Path(self.tmp.name) / 'e6_fwd_mobile.json'

    def tearDown(self):
        self.tmp.cleanup()

    def write(self, value):
        self.p.write_text(value if isinstance(value, str) else json.dumps(value, ensure_ascii=False), encoding='utf-8')

    def test_missing_file_is_none(self):
        self.assertIsNone(me._e6_view(self.p))

    def test_reads_record_and_trims_signals_but_keeps_every_holding(self):
        self.write(e6_doc(n_signals=me.MAX_E6_SIGNALS + 10))
        v = me._e6_view(self.p)
        self.assertEqual(v['data_date'], '2026-10-20')
        self.assertEqual(len(v['signals']), me.MAX_E6_SIGNALS)
        self.assertEqual(v['n_signals'], me.MAX_E6_SIGNALS + 10)
        self.assertEqual([r['code'] for r in v['holding']], ['sz.003001', f'sz.0030{me.MAX_E6_SIGNALS + 9:02d}'])  # 超出前 40 条的持有中也在
        self.assertEqual(v['next']['e6b'][0]['name'], '吉大正元')
        json.dumps(v, allow_nan=False)

    def test_bad_json_and_unknown_format_give_error(self):
        self.write('{not json')
        self.assertIn('error', me._e6_view(self.p))
        self.write(e6_doc(format='something-else'))
        self.assertEqual(me._e6_view(self.p), {'error': 'E6 前向记录的格式不认识'})
        self.write([1, 2])
        self.assertIn('error', me._e6_view(self.p))

    def test_history_curve_is_attached_and_bad_curve_ignored(self):
        self.write(e6_doc())
        self.assertIsNone(me._e6_view(self.p)['curve'])                       # 没有曲线文件：不画图
        cp = self.p.parent / me.E6_CURVE_NAME
        n = me.MAX_E6_CURVE_POINTS + 5
        cp.write_text(json.dumps(dict(format=me.E6_CURVE_FORMAT, first='2010-01-04', last='2026-10-19', total=dict(n=787, mult=12.5),
                                      dates=[f'd{i}' for i in range(n)], equity=[1.0 + i / 100 for i in range(n)], years=[], segs=[], note='x',
                                      full=dict(total=dict(n=559), dates=[f'd{i}' for i in range(n)], equity=[1.0 + i for i in range(n)]))), encoding='utf-8')
        c = me._e6_view(self.p)['curve']
        self.assertEqual(len(c['dates']), me.MAX_E6_CURVE_POINTS)
        self.assertEqual(c['dates'][-1], f'd{n - 1}')
        self.assertEqual(c['total']['n'], 787)
        self.assertEqual(c['full']['total']['n'], 559)                        # 全仓一只票那条也带上、同样截断
        self.assertEqual(len(c['full']['equity']), me.MAX_E6_CURVE_POINTS)
        self.assertEqual(c['full']['first'], '2010-01-04')
        cp.write_text(json.dumps(dict(format=me.E6_CURVE_FORMAT, dates=['a', 'b'], equity=[1.0])), encoding='utf-8')
        self.assertIsNone(me._e6_view(self.p)['curve'])                       # 长度对不上
        cp.write_text('{bad', encoding='utf-8')
        self.assertIsNone(me._e6_view(self.p)['curve'])

    def test_live_reminder_is_attached_and_bad_file_ignored(self):
        self.write(e6_doc())
        self.assertIsNone(me._e6_view(self.p)['live'])
        lp = self.p.parent / me.E6_LIVE_NAME
        top = [dict(rk=i + 1, code=f'sz.0030{i:02d}', gap=1.0) for i in range(9)]
        lp.write_text(json.dumps(dict(format=me.E6_LIVE_FORMAT, day='2026-10-21', open=dict(pick=dict(code='sz.003029', lim=26.61), action='设云条件单', top=top),
                                      close=dict(holdings=[]), error=None)), encoding='utf-8')
        lv = me._e6_view(self.p)['live']
        self.assertEqual(lv['day'], '2026-10-21')
        self.assertEqual(lv['open']['pick']['lim'], 26.61)
        self.assertEqual(len(lv['open']['top']), 6)
        lp.write_text(json.dumps(dict(format='other', day='x')), encoding='utf-8')
        self.assertIsNone(me._e6_view(self.p)['live'])

    def test_environment_path_is_used(self):
        self.write(e6_doc())
        with mock.patch.dict(os.environ, {'NIUNIU_E6_FORWARD': str(self.p)}):
            self.assertEqual(me._e6_view()['fwd_start'], '2026-10-20')


def f_doc(**kw):
    bt = dict(total=dict(cagr=0.471, mdd=-0.311, calmar=1.51, mult=600.0, uw_days=402), segs=[], years=[dict(year=2025, f=0.5, e6=1.0, d4=0.2)],
              dates=['2010-01-29', '2010-02-26'], equity=[1.0, 1.02])
    doc = dict(format=me.F_FORMAT, generated_at='2026-10-21T19:30:00+08:00', rule='r', note='n',
               defs=[dict(id='F1', w_e6=0.3, name='F1 · 30% E6 + 70% D4'), dict(id='F2', w_e6=0.5, name='F2 · 50% E6 + 50% D4'), dict(id='F9', w_e6=0.9)],
               backtest=dict(first='2010-01-04', last='2026-10-19', n_days=4075, corr_daily=0.08, F1=bt, F2=bt, E6=dict(total={}), D4=dict(total={})),
               forward=dict(start='2026-10-21', n=0, dates=[], series={}, note='x', extra='dropped'))
    doc.update(kw)
    return doc


class FViewTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.p = Path(self.tmp.name) / 'f_combo.json'

        # These synthetic strategy records have their own verified-history registry.
        registry = self.p.parent / 'registry.json'
        registry.write_text(json.dumps(dict(format='niuniu-verified-historical-records-v1', records={})))
        registry_patch = mock.patch('quantlab.dipbuy.verified_history.REGISTRY', registry)
        registry_patch.start()
        self.addCleanup(registry_patch.stop)

    def test_daily_batch_supplies_f7_even_without_legacy_f7_page(self):
        combo = f_doc()
        self.write(combo)
        folder = self.p.parent / '.daily_forward'
        folder.mkdir()
        page = {'format': 'niuniu-f7-page-v1', 'def': {'name': 'F7'},
                'forward': {'dates': ['2026-10-21'], 'series': [1.0]}}
        release = dict(day='2026-10-21', combo=combo, f7=page, f8={'rows': []})
        (folder / 'release.json').write_text(json.dumps(release))
        with mock.patch.object(me, 'F_SOURCE', self.p):
            result = me._f_view(self.snap(), self.p)
        self.assertIn('F7', [row['id'] for row in result['defs']])
        self.assertEqual(result['forward']['release_day'], release['day'])
        self.assertEqual(result['forward']['f8'], release['f8'])

    def tearDown(self):
        self.tmp.cleanup()

    def write(self, value):
        self.p.write_text(value if isinstance(value, str) else json.dumps(value, ensure_ascii=False), encoding='utf-8')

    @staticmethod
    def snap(plan_day='2026-10-22', data_date='2026-10-21', holdings=None):
        return dict(plan_day=plan_day, data_date=data_date, holdings=holdings if holdings is not None else dict(equity_wan=100.0))

    def test_missing_file_is_none(self):
        self.assertIsNone(me._f_view(self.snap(), self.p))

    def test_amounts_from_total_assets_and_unknown_ids_dropped(self):
        self.write(f_doc())
        v = me._f_view(self.snap(), self.p)
        json.dumps(v, allow_nan=False)
        self.assertEqual([d['id'] for d in v['defs']], ['F1', 'F2'])
        f1, f2 = v['defs']
        self.assertEqual((f1['e6_amount'], f1['d4_amount'], f1['w_d4']), (300000.0, 700000.0, 0.7))
        self.assertEqual((f2['e6_amount'], f2['d4_amount']), (500000.0, 500000.0))
        self.assertEqual(f1['backtest']['total']['calmar'], 1.51)
        self.assertEqual(v['rebalance'], dict(on_plan_day=False, next='2026-11-02', rule='每月第一个开市日'))
        self.assertNotIn('extra', v['forward'])

    def test_f3_is_an_e6_filter_with_all_money(self):
        b3 = dict(total=dict(cagr=0.63, mdd=-0.288, calmar=2.19), e6_total=dict(cagr=0.76), n_signals=187, segs=[], years=[],
                  dates=['2010-01-29'], equity=[1.0], junk='dropped')
        doc = f_doc(defs=f_doc()['defs'] + [dict(id='F3', kind='e6_filter', w_e6=1.0, name='F3 · x', rule='r3', note='n3', cond=dict(z_lo=-0.4))])
        doc['backtest']['F3'] = b3
        doc['forward'].update(f3_holding=dict(code='sz.000001', buy='2026-10-22'), f3_signals=[dict(date='2026-10-22', ok=True)])
        self.write(doc)
        v = me._f_view(self.snap(), self.p)
        json.dumps(v, allow_nan=False)
        self.assertEqual([d['id'] for d in v['defs']], ['F1', 'F2', 'F3'])
        f3 = v['defs'][2]
        self.assertEqual((f3['kind'], f3['w_e6'], f3['w_d4'], f3['e6_amount'], f3['d4_amount']), ('e6_filter', 1.0, 0.0, 1000000.0, 0.0))
        self.assertEqual((f3['rule'], f3['note'], f3['cond']), ('r3', 'n3', dict(z_lo=-0.4)))
        self.assertEqual(f3['backtest']['n_signals'], 187)
        self.assertNotIn('junk', f3['backtest'])
        self.assertEqual(v['forward']['f3_holding']['code'], 'sz.000001')
        self.assertEqual(v['forward']['f3_signals'][0]['ok'], True)

    def test_f4_is_also_an_e6_filter(self):
        b4 = dict(total=dict(cagr=0.854, mdd=-0.533, calmar=1.60), n_signals=512, segs=[], years=[], dates=['2010-01-29'], equity=[1.0],
                  recent=[dict(date='2026-07-09', code='sh.603000', name='x', ret=0.059, z=-0.79)])
        doc = f_doc(defs=f_doc()['defs'] + [dict(id='F3', kind='e6_filter', w_e6=1.0, name='F3 · x', cond=dict(max_other=0, z_lo=-0.4)),
                                             dict(id='F4', kind='e6_filter', w_e6=1.0, name='F4 · y', rule='r4', note='n4', cond=dict(z_lo=-0.4, z_hi=0.6))])
        doc['backtest']['F4'] = b4
        doc['forward'].update(f4_holding=dict(code='sh.600001', buy='2026-10-22'), f4_signals=[dict(date='2026-10-22', ok=False, reasons=['z'], taken=False)],
                              z_now=dict(date='2026-10-21', z=-0.7656, calm=False))
        self.write(doc)
        v = me._f_view(self.snap(), self.p)
        json.dumps(v, allow_nan=False)
        self.assertEqual([d['id'] for d in v['defs']], ['F1', 'F2', 'F3', 'F4'])
        f4 = v['defs'][3]
        self.assertEqual((f4['kind'], f4['w_e6'], f4['w_d4'], f4['e6_amount'], f4['d4_amount']), ('e6_filter', 1.0, 0.0, 1000000.0, 0.0))
        self.assertEqual((f4['rule'], f4['note'], f4['cond']), ('r4', 'n4', dict(z_lo=-0.4, z_hi=0.6)))
        self.assertEqual(f4['backtest']['n_signals'], 512)
        self.assertEqual(v['forward']['f4_holding']['code'], 'sh.600001')
        self.assertEqual(v['forward']['f4_signals'][0]['reasons'], ['z'])
        self.assertEqual(f4['backtest']['recent'][0]['date'], '2026-07-09')        # 回测里做过的笔
        doc['backtest']['F4'] = dict(b4, recent=[dict(date=f'2020-01-{i % 28 + 1:02d}', code='sh.603000', ret=0.01, z=-0.5) for i in range(300)])
        self.write(doc)
        self.assertEqual(len(me._f_view(self.snap(), self.p)['defs'][3]['backtest']['recent']), 300)      # 全部笔都带上，页面默认显示 15 笔、可展开
        self.assertEqual(v['forward']['z_now'], dict(date='2026-10-21', z=-0.7656, calm=False))      # 下一个交易日的大盘条件

    def test_f5_speed_buy_keeps_only_summary_numbers(self):
        b5 = dict(total=dict(cagr=1.399, mdd=-0.335), e6_total=dict(cagr=1.017), ideal_total=dict(cagr=1.419), cmp_label='F4（摸板后 3 秒）',
                  n_signals=123, n_early=55, n_early_notouch=5, n_grab=5, n_missing_l2=0, l2_from='2023-01-01', l2_last='2026-10-15',
                  segs=[], years=[], dates=['2023-01-31'], equity=[1.0], recent=[dict(date='2026-09-23', how='提前', disc=0.012, ret=0.05)],
                  fills=[dict(key='x', H1_px=123400)])
        buy = dict(kind='speed', lv=0.07, w=30, sp=0.03, delay=3)
        doc = f_doc(defs=f_doc()['defs'] + [dict(id='F5', kind='e6_filter', w_e6=1.0, name='F5 · z', rule='r5', note='n5', cond=dict(z_lo=-0.4, z_hi=0.6), buy=buy)])
        doc['backtest']['F5'] = b5
        doc['forward'].update(f5_holding=None, f5_signals=[dict(date='2026-10-22', ok=True, l2='待逐笔')], f5_note='等逐笔', f5_l2_last='2026-10-15')
        self.write(doc)
        v = me._f_view(self.snap(), self.p)
        json.dumps(v, allow_nan=False)
        f5 = v['defs'][2]
        self.assertEqual((f5['id'], f5['kind'], f5['buy']), ('F5', 'e6_filter', buy))
        self.assertEqual((f5['backtest']['n_early'], f5['backtest']['cmp_label'], f5['backtest']['l2_last']), (55, 'F4（摸板后 3 秒）', '2026-10-15'))
        self.assertNotIn('fills', f5['backtest'])                                  # 逐笔推断的明细不进快照，只要汇总数字
        self.assertEqual((v['forward']['f5_signals'][0]['l2'], v['forward']['f5_note']), ('待逐笔', '等逐笔'))

    def test_f6_peer_rule_keeps_only_summary_numbers(self):
        b6 = dict(total=dict(cagr=1.62, mdd=-0.335), e6_total=dict(cagr=1.355), ideal_total=dict(cagr=1.419), cmp_label='F5（同样按逐笔推断）',
                  n_signals=123, n_trades=62, n_skip=17, n_early=50, n_early_notouch=4, n_grab=5, n_missing_l2=0, l2_from='2023-01-01', l2_last='2026-10-15',
                  segs=[], years=[], dates=['2023-01-31'], equity=[1.0], recent=[], peers=[dict(key='x', n_seal=0)])
        buy, peer = dict(kind='speed', lv=0.07, w=30, sp=0.03, delay=3), dict(min_sealed=1)
        doc = f_doc(defs=f_doc()['defs'] + [dict(id='F6', kind='e6_filter', w_e6=1.0, name='F6 · p', rule='r6', note='n6', cond=dict(z_lo=-0.4, z_hi=0.6),
                                                 buy=buy, peer=peer)])
        doc['backtest']['F6'] = b6
        doc['forward'].update(f6_holding=None, f6_signals=[dict(date='2026-10-22', ok=True, l2='没买（别的昨日涨停一只都没封）')], f6_note='等逐笔', f6_l2_last='2026-10-15')
        self.write(doc)
        v = me._f_view(self.snap(), self.p)
        json.dumps(v, allow_nan=False)
        f6 = v['defs'][2]
        self.assertEqual((f6['id'], f6['kind'], f6['buy'], f6['peer']), ('F6', 'e6_filter', buy, peer))
        self.assertEqual((f6['backtest']['n_skip'], f6['backtest']['n_trades'], f6['backtest']['cmp_label']), (17, 62, 'F5（同样按逐笔推断）'))
        self.assertNotIn('peers', f6['backtest'])                                  # 每笔的同伴明细不进快照
        self.assertEqual((v['forward']['f6_signals'][0]['l2'], v['forward']['f6_note']), ('没买（别的昨日涨停一只都没封）', '等逐笔'))

    def test_f5_1_volume_exit_keeps_only_summary_numbers(self):
        b51 = dict(total=dict(cagr=1.074, mdd=-0.49), e6_total=dict(cagr=0.999, mdd=-0.49), ideal_total=dict(cagr=0.917), cmp_label='F5（同样按逐笔推断）',
                   n_signals=433, n_trades=215, n_volsell=8, volsell_years={'2024': 3}, n_early=183, n_early_notouch=17, n_grab=10, n_missing_l2=0,
                   l2_from='2017-01-01', l2_last='2026-10-27', segs=[], years=[], dates=['2017-01-31'], equity=[1.0],
                   recent=[dict(date='2024-08-13', code='sz.000509', ret=-0.05, how='提前', vol=True)], vols=[dict(t='2024-08-14', k=8)])
        buy = dict(kind='speed', lv=0.07, w=30, sp=0.03, delay=3)
        ex = dict(kind='vol_ratio', hm='14:50', max_days=5, x=5.0, look=20, n=5, low=0.3)
        doc = f_doc(defs=f_doc()['defs'] + [dict(id='F5-1', kind='e6_filter', w_e6=1.0, name='F5-1 · p', rule='r', note='n', cond=dict(z_lo=-0.4, z_hi=0.6),
                                                 buy=buy, exit=ex, base='F5')])
        doc['backtest']['F5-1'] = b51
        doc['forward'].update({'f5-1_holding': None, 'f5-1_signals': [dict(date='2026-10-22', ok=True, l2='待逐笔')], 'f5-1_note': '等逐笔', 'f5-1_l2_last': '2026-10-27'})
        self.write(doc)
        v = me._f_view(self.snap(), self.p)
        json.dumps(v, allow_nan=False)
        f51 = v['defs'][2]
        self.assertEqual((f51['id'], f51['kind'], f51['buy'], f51['exit'], f51['base']), ('F5-1', 'e6_filter', buy, ex, 'F5'))
        self.assertEqual((f51['backtest']['n_volsell'], f51['backtest']['volsell_years'], f51['backtest']['recent'][0]['vol']), (8, {'2024': 3}, True))
        self.assertNotIn('vols', f51['backtest'])                                  # 每个持仓日的量比明细不进快照
        self.assertEqual((v['forward']['f5-1_signals'][0]['l2'], v['forward']['f5-1_note'], v['forward']['f5-1_l2_last']), ('待逐笔', '等逐笔', '2026-10-27'))

    def test_first_open_day_of_month_is_a_rebalance_day(self):
        self.write(f_doc())
        v = me._f_view(self.snap(plan_day='2026-11-02', data_date='2026-10-30'), self.p)
        self.assertEqual(v['rebalance']['on_plan_day'], True)
        self.assertEqual(v['rebalance']['next'], '2026-11-02')
        v = me._f_view(self.snap(plan_day='2026-12-30', data_date='2026-12-29'), self.p)
        self.assertEqual(v['rebalance']['next'], '2027-01-04')                  # 跨年：跳过 1 月 1 日和周末

    def test_holdings_error_gives_no_amounts(self):
        self.write(f_doc())
        v = me._f_view(self.snap(holdings=dict(error='x')), self.p)
        self.assertIsNone(v['equity'])
        self.assertIsNone(v['defs'][0]['e6_amount'])

    def test_bad_json_and_unknown_format_give_error(self):
        self.write('{bad')
        self.assertIn('error', me._f_view(self.snap(), self.p))
        self.write(f_doc(format='other'))
        self.assertEqual(me._f_view(self.snap(), self.p), {'error': '策略 F 数据的格式不认识'})

    def test_e6_prep_is_attached_to_live(self):
        d = Path(self.tmp.name)
        (d / me.E6_LIVE_NAME).write_text(json.dumps(dict(format=me.E6_LIVE_FORMAT, day='2026-10-22', open=None, close=None, error=None)), encoding='utf-8')
        self.assertIsNone(me._e6_live(d / me.E6_LIVE_NAME)['prep'])
        (d / me.E6_CANDS_NAME).write_text(json.dumps(dict(format='niuniu-e6-live-cands-v1', day='2026-10-22', prev='2026-10-21',
                                                          cands=[{'code': 'sz.000001'}] * 3, error=None)), encoding='utf-8')
        self.assertEqual(me._e6_live(d / me.E6_LIVE_NAME)['prep'], dict(day='2026-10-22', prev='2026-10-21', generated_at=None, n=3, error=None, f3=None))
        (d / me.E6_CANDS_NAME).write_text(json.dumps(dict(format='niuniu-e6-live-cands-v1', day='2026-10-22', prev='2026-10-21', cands=[], error=None,
                                                          f3=dict(z=-0.62, calm=False, z_lo=-0.4, error=None))), encoding='utf-8')
        self.assertEqual(me._e6_live(d / me.E6_LIVE_NAME)['prep']['f3'], dict(z=-0.62, calm=False, error=None))      # F3：只带按天的那部分


class SnapshotAndPublishTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.out = Path(self.tmp.name)
        self.panel = make_panel(np.full((60, 8), 10.0))
        self.now = datetime.fromisoformat(self.panel.last_date).replace(hour=20, tzinfo=SH)
        self.env = mock.patch.dict(os.environ, {'NIUNIU_E6_FORWARD': str(self.out / 'no-e6.json'),       # 不读台式机上真的 E6 记录
                                                'NIUNIU_F_COMBO': str(self.out / 'no-f.json')})          # 也不读真的策略 F
        self.env.start()

    def tearDown(self):
        self.env.stop()
        self.tmp.cleanup()

    def test_snapshot_carries_e6_and_survives_e6_failure(self):
        p = self.out / 'e6.json'
        p.write_text(json.dumps(e6_doc(), ensure_ascii=False), encoding='utf-8')
        with self.patched(), mock.patch.dict(os.environ, {'NIUNIU_E6_FORWARD': str(p)}):
            snap = me.build_snapshot(self.out, self.panel, None, {}, now=self.now)
        self.assertEqual(snap['e6']['data_date'], '2026-10-20')
        with self.patched(), mock.patch.object(me, '_e6_view', side_effect=RuntimeError('boom')):
            snap = me.build_snapshot(self.out, self.panel, None, {}, now=self.now)
        self.assertEqual(snap['e6'], {'error': 'RuntimeError: boom'})
        self.assertIn('kind', snap['signals'][me.autorecord.KINDS[0]])
        json.dumps(snap, allow_nan=False)

    def test_publish_rejects_missing_batch_before_any_transfer(self):
        release = self.out / '.daily_forward' / 'release.json'
        release.parent.mkdir()
        release.write_text('{}', encoding='utf-8')
        with self.patched(), mock.patch.object(me, 'push_bytes') as push:
            result = me.publish(self.out, self.panel, None, {}, now=self.now, passphrase=PASS,
                                config=dict(host='root@h', remote_dir='/srv/x'))
        push.assert_not_called()
        self.assertEqual(result['status'], 'error')
        self.assertIn('Missing verified daily batch', result['message'])

    def patched(self):
        # Keep the batch sentinel next to the synthetic feed, away from the host's real release.
        return mock.patch.multiple(me, F_SOURCE=self.out / 'no-f.json', _signal_view=lambda k, *a: {'kind': k}, _forward_view=lambda o, p, c, k: {'kind': k},
                                   _holdings_view=lambda *a: {'plans': {}})

    def test_snapshot_shape_and_freshness(self):
        with self.patched():
            snap = me.build_snapshot(self.out, self.panel, None, {}, now=self.now)
            stale = me.build_snapshot(self.out, self.panel, None, {}, now=self.now + timedelta(days=3))
        self.assertEqual(snap['format'], me.SNAPSHOT_FORMAT)
        self.assertEqual(snap['data_date'], self.panel.last_date)
        self.assertTrue(snap['fresh'])
        self.assertFalse(stale['fresh'])
        self.assertEqual(snap['kinds'], list(me.autorecord.KINDS))
        self.assertEqual(set(snap['signals']), set(snap['forward']))
        json.dumps(snap, allow_nan=False)

    def test_snapshot_carries_recent_closes_for_every_stock_it_mentions(self):
        codes = [str(c) for c in self.panel.codes[:3]]
        with mock.patch.multiple(me, _signal_view=lambda k, *a: {'picks': [{'code': codes[0], 'name': '甲'}]},
                                 _forward_view=lambda o, p, c, k: {'records': [{'rows': [{'code': codes[1]}]}]},
                                 _holdings_view=lambda *a: {'holdings': [{'code': codes[2]}, {'code': 'not-a-code'}]}), \
                mock.patch('quantlab.dipbuy.panel.ready_dirs', side_effect=RuntimeError('no catalog')):
            snap = me.build_snapshot(self.out, self.panel, None, {codes[0]: '甲'}, now=self.now)
        st = snap['stocks']
        self.assertEqual(set(st['series']), set(codes))
        n = min(me.STOCK_DAYS, len(self.panel.dates))
        self.assertEqual(len(st['dates']), n)
        self.assertEqual(st['dates'][-1], self.panel.last_date)
        j = list(self.panel.codes).index(codes[0])
        self.assertAlmostEqual(st['series'][codes[0]]['c'][-1], float(self.panel.c[-1, j]), places=3)     # 没有日 K 文件：退回面板收盘价
        self.assertEqual(st['series'][codes[0]]['name'], '甲')
        self.assertEqual(snap['holdings']['holdings'][0].get('name'), None)                              # 名称表里没有的不乱填
        json.dumps(snap, allow_nan=False)

    def test_stock_series_reads_daily_bars_and_fills_missing_names(self):
        import pandas as pd
        code = str(self.panel.codes[0])
        qfq = Path(self.tmp.name) / 'qfq'
        qfq.mkdir()
        days = [str(d) for d in self.panel.dates[-3:]]
        pd.DataFrame(dict(date=pd.to_datetime(days), code=code, open=[1.0, 2.0, 3.0], high=[1.5, 2.5, 3.5], low=[0.5, 1.5, 2.5],
                          close=[1.2, 2.2, 3.2], volume=[100, 200, 300], amount=0.0, factor=1.0)).to_parquet(qfq / (code.replace('.', '_') + '.parquet'))
        snap = {'forward': {'x': {'portfolio': {'open_positions': [{'code': code, 'mtm': 0.1}]}}}}
        me._fill_names(snap, {code: '甲股份'})
        self.assertEqual(snap['forward']['x']['portfolio']['open_positions'][0]['name'], '甲股份')
        st = me._stock_series(self.panel, snap, {code: '甲股份'}, qfq_dir=qfq)
        ser = st['series'][code]
        self.assertEqual((ser['o'][-1], ser['h'][-1], ser['l'][-1], ser['c'][-1], ser['v'][-1]), (3.0, 3.5, 2.5, 3.2, 300))
        self.assertIsNone(ser['o'][0])                                                                 # 文件里没有的日子留空
        self.assertEqual(st['adjust'], 'qfq')

    def test_publish_skips_without_config_or_passphrase_and_never_raises(self):
        self.assertEqual(me.publish(self.out, self.panel, None, {})['status'], 'skipped')
        me.save_config(self.out, host='root@h', remote_dir='/srv/x')
        self.assertEqual(me.publish(self.out, self.panel, None, {})['status'], 'skipped')
        me.set_passphrase(self.out, PASS)
        with self.patched(), mock.patch.object(me, 'push_bytes', side_effect=RuntimeError('network down')):
            res = me.publish(self.out, self.panel, None, {}, now=self.now)
        self.assertEqual(res['status'], 'error')
        self.assertIn('network down', res['message'])

    def test_publish_pushes_encrypted_data_json(self):
        me.save_config(self.out, host='root@h', remote_dir='/srv/x')
        me.set_passphrase(self.out, PASS)
        sent = {}
        with self.patched(), mock.patch.object(me, 'push_bytes', lambda host, path, data, **kw: sent.update(host=host, path=path, data=data)):
            res = me.publish(self.out, self.panel, None, {}, now=self.now)
        self.assertEqual(res['status'], 'pushed')
        self.assertEqual((sent['host'], sent['path']), ('root@h', '/srv/x/data.json'))
        env = json.loads(sent['data'])
        self.assertEqual(me.decrypt_envelope(env, PASS)['data_date'], self.panel.last_date)

    def test_disabled_config_is_skipped(self):
        me.save_config(self.out, host='root@h', remote_dir='/srv/x', enabled=False)
        me.set_passphrase(self.out, PASS)
        with mock.patch.object(me, 'push_bytes') as push:
            self.assertEqual(me.publish(self.out, self.panel, None, {})['status'], 'skipped')
        push.assert_not_called()

    def test_published_status_access_is_inside_encrypted_snapshot(self):
        cfg = dict(host='root@h', remote_dir='/srv/x', url='https://test.example', share_live_status=True)
        def assign(snap, config, passphrase):
            snap['live_status_access'] = 'only-for-this-test'
        with self.patched(), mock.patch('quantlab.dipbuy.status_reader.attach_status_access', side_effect=assign) as provision, mock.patch.object(me, 'push_bytes') as push:
            result = me.publish(self.out, self.panel, None, {}, config=cfg, passphrase=PASS)
        self.assertEqual(result['status'], 'pushed')
        provision.assert_called_once()
        data = push.call_args.args[2]
        self.assertNotIn(b'only-for-this-test', data)
        self.assertEqual(me.decrypt_envelope(json.loads(data), PASS)['live_status_access'], 'only-for-this-test')

    def test_compressed_publication_pairs_history_and_keeps_plain_fallback(self):
        def assign(snap, config, passphrase):
            snap['live_status_access'] = 'only-for-this-test'
        for compress in (False, True):
            cfg = dict(host='root@h', remote_dir='/srv/x', url='https://test.example', share_live_status=True, **(dict(compress=True) if compress else {}))
            sent = {}
            with self.patched(), mock.patch('quantlab.dipbuy.status_reader.attach_status_access', side_effect=assign), \
                    mock.patch.object(me, 'verify_status_contract'), mock.patch.object(me, 'KDF_ITERATIONS', 1000), \
                    mock.patch.object(me, '_content_receipt', return_value=dict(target='t', sections=['P1'])), \
                    mock.patch.object(me, 'push_bytes', lambda host, path, data, **kw: sent.update({path.split('/')[-1]: json.loads(data)})):
                result = me.publish(self.out, self.panel, None, {}, config=cfg, passphrase=PASS, now=self.now)
            self.assertEqual(result['status'], 'pushed', result)
            self.assertEqual(sorted(sent), ['data.json', 'home.json', 'research.json'])
            self.assertNotIn('zip', sent['data.json'])
            self.assertEqual([sent[k].get('zip') for k in ('home.json', 'research.json')], ['gzip' if compress else None] * 2)
            home, full, data = (me.decrypt_envelope(sent[k], PASS) for k in ('home.json', 'research.json', 'data.json'))
            self.assertEqual(home['history_iv'], sent['research.json']['iv'])
            self.assertEqual(full, data)
            if not compress:
                self.assertEqual(sent['research.json'], sent['data.json'])

    def test_compress_setting_stays_with_configured_site(self):
        args = dict(host='root@h', remote_dir='/srv/x', url='https://test.example')
        cfg = me.save_config(self.out, **args)
        self.assertNotIn('compress', me.load_config(self.out))
        me._write_private(me._config_path(self.out), json.dumps(dict(cfg, compress=True)))
        me.save_config(self.out, **args)
        self.assertTrue(me.load_config(self.out)['compress'])
        me.save_config(self.out, **dict(args, remote_dir='/srv/other'))
        self.assertNotIn('compress', me.load_config(self.out))

    def test_status_access_setting_stays_with_configured_site(self):
        args = dict(host='root@h', remote_dir='/srv/x', url='https://test.example')
        cfg = me.save_config(self.out, **args)
        cfg['share_live_status'] = True
        me._write_private(me._config_path(self.out), json.dumps(cfg))
        me.save_config(self.out, **args)
        self.assertTrue(me.load_config(self.out)['share_live_status'])
        me.save_config(self.out, **dict(args, remote_dir='/srv/other'))
        self.assertFalse(me.load_config(self.out).get('share_live_status'))

    def test_push_bytes_uses_batchmode_and_atomic_move(self):
        with mock.patch.object(me.subprocess, 'run') as run:
            run.return_value = mock.Mock(returncode=0, stdout=me.hashlib.sha256(b'abc').hexdigest().encode() + b'  data.json', stderr=b'')
            me.push_bytes('root@h', '/srv/x/data.json', b'abc')
        cmd = run.call_args.args[0]
        self.assertEqual(cmd[:3], ['ssh', '-o', 'BatchMode=yes'])
        self.assertRegex(cmd[-1], r'mv /srv/x/data\.json\.[0-9a-f]+\.tmp /srv/x/data\.json; sha256sum /srv/x/data\.json')
        self.assertEqual(run.call_args.kwargs['input'], b'abc')
        for bad in ('relative/x', '/srv/a b', '/srv/x;rm -rf'):
            with self.assertRaises(ValueError):
                me.push_bytes('root@h', bad, b'')
        with mock.patch.object(me.subprocess, 'run', return_value=mock.Mock(returncode=255, stderr='denied'.encode())):
            with self.assertRaisesRegex(RuntimeError, '远端快照回读校验失败'):
                me.push_bytes('root@h', '/srv/x/data.json', b'')

        with mock.patch.object(me.subprocess, 'run', return_value=mock.Mock(returncode=0, stdout=b'wrong digest')):
            with self.assertRaisesRegex(RuntimeError, '远端快照回读校验失败'):
                me.push_bytes('root@h', '/srv/x/data.json', b'abc')


class SnapshotPublicationTests(unittest.TestCase):
    def test_preview_defers_history_and_preserves_original(self):
        snap = {'stocks': {'series': {'demo': [1]}},
                'site_comparison': {'rows': {'A': {'equity': [1,2], 'cagr': 0.2}}},
                'f_catalog': {'accounts': {'B': {'equity': [1,3]}}},
                'f': {'defs': [{'backtest': {'equity': [1,4]}}]}}
        preview = me.preview_snapshot(snap, 'version')
        self.assertEqual(preview['history_iv'], 'version')
        self.assertNotIn('stocks', preview)
        self.assertEqual(preview['site_comparison']['rows']['A'], {'cagr': 0.2})
        self.assertNotIn('equity', preview['f_catalog']['accounts']['B'])
        self.assertNotIn('equity', preview['f']['defs'][0]['backtest'])
        self.assertEqual(snap['f']['defs'][0]['backtest']['equity'], [1,4])

    def test_live_sections_are_validated_individually(self):
        cfg = {'host':'test','remote_dir':'/test'}
        snap = {'f_catalog':{'strategies':{'G1':{},'P1':{}}},'live_status_access':'test'}
        self.assertEqual(set(me._content_receipt(snap, cfg)['sections']), {'G1','P1','live_status_access'})
        del snap['f_catalog']['strategies']['G1']
        self.assertNotIn('G1', me._content_receipt(snap, cfg)['sections'])


if __name__ == '__main__':
    unittest.main()
