#!/usr/bin/env python3
"""tools/pages_wait.py — استنّى بناء الموقع الجاري قبل ما تدفع للفرع الحيّ (المالك seq 2371/2376).
السبب: كلّ push بيلغي بناء Pages اللي قبله (~٣ دقايق) ⇒ ٧ جلسات نشرت كلّ دقيقتين والموقع وقف ١٧ دقيقة على نسخة قديمة.
  python3 tools/pages_wait.py          ← بيستنّى (حدّ أقصى ٥ دقايق) وبيرجع · release.py بيناديه لحاله
بلا gh أو بلا نت ⇒ ما بيوقف النشر."""
import datetime, json, subprocess, sys, time

API = 'repos/general-media-tech/system__v/actions/runs?per_page=1'
STALE_S = 480   # بناء أقدم من ٨ دقايق وما خلص = معلّق ⇒ ما منستنّاه


def running():
    """عمر البناء الجاري بالثواني، أو None إذا ما في"""
    r = subprocess.run(['gh', 'api', API], capture_output=True, text=True, timeout=20)
    if r.returncode != 0:
        return None
    runs = json.loads(r.stdout).get('workflow_runs') or []
    if not runs or runs[0].get('status') == 'completed':
        return None
    t = datetime.datetime.strptime(runs[0]['created_at'], '%Y-%m-%dT%H:%M:%SZ')
    age = (datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None) - t).total_seconds()
    return age if age < STALE_S else None


def wait(limit=300, step=8):
    t0, said = time.time(), False
    while time.time() - t0 < limit:
        try:
            age = running()
        except Exception:
            return False
        if age is None:
            return said
        if not said:
            print('   ⏳ في بناء جاري للموقع (من %dث) — بستنّاه يخلص حتى ما ينلغي' % age, flush=True); said = True
        time.sleep(step)
    print('   ⚠ البناء طوّل أكتر من %dث — بكمّل النشر' % limit, flush=True)
    return True


if __name__ == '__main__':
    wait(); print('✅ ما في بناء جاري — فيك تدفع')
    sys.exit(0)
