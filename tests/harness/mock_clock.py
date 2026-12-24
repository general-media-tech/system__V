# خادم الاختبار بساعة تانية: python3 tests/harness/mock_clock.py 2027-01-01T09:00:00 8411
import sys, os, datetime, runpy
_R = datetime.datetime; _OFF = _R.fromisoformat(sys.argv[1]) - _R.utcnow()
class _D(_R):
    @classmethod
    def utcnow(c): return _R.utcnow() + _OFF
    @classmethod
    def now(c, tz=None): return _R.now(tz) + _OFF
datetime.datetime = _D
sys.argv = [sys.argv[0], sys.argv[2]]
runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mock.py'), run_name='__main__')
