"""Korean narration through the library's edge-tts wrapper (core/tts/tts_zh.py), which reads any edge-tts voice.
edge-tts pins certifi's CA list; behind a TLS-inspecting proxy the CA in SSL_CERT_FILE has to be used instead.
Verification stays on: only the CA file changes. Usage: python tools/tts_ko.py <LIB> lines.json out_dir [tts_zh.py options]"""
import os, runpy, sys
import certifi
ca = os.environ.get('SSL_CERT_FILE') or os.environ.get('REQUESTS_CA_BUNDLE')
if ca and os.path.exists(ca): certifi.where = lambda: ca
lib = sys.argv[1]
sys.argv = [os.path.join(lib, 'core/tts/tts_zh.py')] + sys.argv[2:]
runpy.run_path(sys.argv[0], run_name='__main__')
