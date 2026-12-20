import importlib.util, unittest
from pathlib import Path
p=Path(__file__).with_name('sanitize_carrier_sample.py')
spec=importlib.util.spec_from_file_location('san',p); san=importlib.util.module_from_spec(spec); spec.loader.exec_module(san)
class SanitizerTests(unittest.TestCase):
 def test_sat_tracking_and_phone(self):
  x=san.sanitize('<p>SAT123456789</p><p>+963 944 123 456</p>','sat')
  self.assertIn('SAT000000001',x); self.assertIn('0000000000',x); self.assertNotIn('123456789',x)
 def test_babel_tracking(self):
  self.assertIn('BAB000000001',san.sanitize('BBL123456789','babel'))
 def test_credentials(self):
  x=san.sanitize('<input token="secret"><a href="/?csrf=secret">x</a>','sat')
  self.assertNotIn('secret',x); self.assertIn('REDACTED',x)
 def test_email(self): self.assertIn('redacted@example.invalid',san.sanitize('a@b.com','sat'))
 def test_markup_preserved(self):
  x=san.sanitize('<div class="status">SAT123456789</div>','sat')
  self.assertIn('<div class="status">',x); self.assertIn('</div>',x)
if __name__=='__main__': unittest.main(verbosity=2)
