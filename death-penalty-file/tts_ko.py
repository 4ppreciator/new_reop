"""tts_zh.py 를 이 환경의 프록시 CA 로 실행 (edge-tts 한국어)"""
import ssl, sys, runpy
import edge_tts.communicate as c
c.SSL_CTX = ssl.create_default_context(cafile="/root/.ccr/ca-bundle.crt")
sys.argv = [sys.argv[1]] + sys.argv[2:]
runpy.run_path(sys.argv[0], run_name='__main__')
