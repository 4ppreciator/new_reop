# 내레이션: 구절마다 따로 만들어 박자 위에 놓는다. 박 번호는 영상 시작이 0, 한 박 0.6688초
import asyncio,edge_tts,edge_tts.communicate as ec,json,os,ssl
if os.environ.get('SSL_CERT_FILE'): ec.SSL_CTX=ssl.create_default_context(cafile=os.environ['SSL_CERT_FILE'])   # 프록시 환경의 CA 번들
os.chdir(os.path.dirname(os.path.abspath(__file__))); B=.6688
L=[(0,"이 상을, 조심하라.","-2%"),(4,"관상은, 얼굴에서 다섯 산을 본다.","+14%"),(16,"가운데 산, 코.","-4%"),(19.5,"한번 쥔 재물은, 놓지 않는다.","+4%"),(24,"동쪽과 서쪽, 광대.","+18%"),(27.5,"권세가 높으니, 곁에 욕심이 모인다.","+16%"),(32,"남쪽 산, 이마.","-2%"),(35.5,"그늘이 깊다.","-4%"),(37.4,"숨긴 것이 많다.","+2%"),(40,"산길은, 쉰여섯에서 끊긴다.","+6%"),(44,"그런데,","-10%"),(46,"먼저 쓰러진 건,","-4%"),(48.5,"곁에 있던 자들이었다.","-4%"),(52,"업보는,","-10%"),(54,"혼자 오지 않는다.","-8%")]
async def one(i):
    b,s,r=L[i]; c=edge_tts.Communicate(s,"ko-KR-InJoonNeural",rate=r,pitch="-22Hz",boundary="WordBoundary"); w=[]
    with open(f"cache/p{i}.mp3","wb") as f:
        async for k in c.stream():
            if k["type"]=="audio": f.write(k["data"])
            elif k["type"]=="WordBoundary": w.append([k["offset"]/1e7,(k["offset"]+k["duration"])/1e7,k["text"]])
    o=b*B+.03-w[0][0]; return dict(file=f"p{i}.mp3",at=round(o,3),text=s,words=[[round(a+o,3),round(e+o,3),t] for a,e,t in w])
async def main():
    W=await asyncio.gather(*[one(i) for i in range(len(L))]); json.dump(W,open("cache/words.json","w"),ensure_ascii=False)
    for i,p in enumerate(W):
        nx=W[i+1]["words"][0][0] if i+1<len(W) else 40.13; print(p["words"][0][0],p["words"][-1][1],"여유",round(nx-p["words"][-1][1],2),p["text"])
asyncio.run(main())
