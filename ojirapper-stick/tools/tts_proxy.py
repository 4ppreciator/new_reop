"""Run the library's tts_zh.py through this machine's HTTPS proxy (edge-tts's aiohttp ignores HTTPS_PROXY)."""
import os, sys, ssl, runpy
import edge_tts, edge_tts.communicate as cm
proxy = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
ca = '/root/.ccr/ca-bundle.crt'
if os.path.exists(ca): cm.SSL_CTX = ssl.create_default_context(cafile=ca)
_init = cm.Communicate.__init__
def init(self, *a, **k):
    if proxy: k.setdefault('proxy', proxy)
    _init(self, *a, **k)
cm.Communicate.__init__ = init; edge_tts.Communicate.__init__ = init
sys.argv = [os.path.join(os.environ['LIB'], 'core/tts/tts_zh.py')] + sys.argv[1:]
runpy.run_path(sys.argv[0], run_name='__main__')
