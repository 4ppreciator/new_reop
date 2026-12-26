"""Make the Korean voice clips (insults and laughter) with edge-tts: python3 voices.py OUT_DIR
Then turn them into trimmed 48 kHz mono WAVs, which sound.py reads. Behind a TLS proxy set SSL_CERT_FILE to its CA bundle."""
import asyncio
import os
import pathlib
import subprocess
import sys

if os.environ.get("SSL_CERT_FILE"):
    import certifi
    certifi.where = lambda: os.environ["SSL_CERT_FILE"]
import edge_tts

OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
V=["ko-KR-InJoonNeural","ko-KR-HyunsuMultilingualNeural","ko-KR-SunHiNeural"]
W=["쓸모없어!","패배자!","실패작!","멍청이!","못난이!","한심해!","하찮아.","나약해!","바보!","꼴불견!","포기해!","넌 안 돼!","주제넘어!","겁쟁이!","소용없어!","네가 뭘!","창피해!","형편없어!"]
L=["하하하하하!","푸하하하하!","아하하하, 하하하!","크하하하하!","히히히히히!","깔깔깔깔깔!"]
J=[]
for i,w in enumerate(W):
    J.append((f"w{i:02d}a",w,V[i%3],["+8%","+14%","+4%"][i%3],["-6Hz","+0Hz","+4Hz"][i%3])); J.append((f"w{i:02d}b",w,V[(i+1)%3],"+10%",["+2Hz","-10Hz","+6Hz"][i%3]))
for i,w in enumerate(L):
    for j,v in enumerate(V): J.append((f"l{i}{j}",w,v,["+6%","+16%","+10%"][j],["-12Hz","+6Hz","+8Hz"][(i+j)%3]))
async def one(n,t,v,r,p,sem):
    async with sem:
        for a in range(3):
            try: await edge_tts.Communicate(t,v,rate=r,pitch=p).save(str(OUT / (n + ".mp3"))); return
            except Exception as e: err=e; await asyncio.sleep(1)
        print(n,v,err)
async def main():
    s=asyncio.Semaphore(6); await asyncio.gather(*[one(*j,s) for j in J])
asyncio.run(main())
TRIM = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse"
for f in sorted(OUT.glob("*.mp3")):
    if f.stat().st_size: subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(f), "-ac", "1", "-ar", "48000", "-af", TRIM, str(f.with_suffix(".wav"))])
