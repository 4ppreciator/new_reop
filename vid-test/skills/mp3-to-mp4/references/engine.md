# 엔진 쓰는 법

차례: 연출표 plan.json · 자막 captions.txt · 장면 film.js · 시간 함수 · 공 · 물건 · 지도 · 카메라와 장치 · 흔한 실수

전체 모습은 `assets/catalog.jpg` 를 열어 본다. 완성된 예는 `examples/` 에 있다.

좌표는 720×1280. 무대 가운데 (360,515), 바닥 `GY`=705, 자막 자리 834~918(그림을 넣지 않는다). 물건은 따로 적지 않으면 **바닥 가운데**가 기준이고 `s`=1 일 때 높이 100~200. `(가운데)`라고 적힌 것은 가운데가 기준이다.

## 연출표 plan.json

시각은 모두 **말**로 적는다. 배속이나 쉼을 바꿔도 그림이 따라온다.

| 쓰기 | 뜻 |
|---|---|
| `"약속"` | 그 낱말이 시작될 때 |
| `"약속$"` | 그 말이 끝날 때 |
| `"약속#2"` | 두 번째 나올 때 |
| `"약속+.3"` `"약속-.2"` | 0.3초 뒤, 0.2초 앞(원음 기준) |
| `12.5` | 원음의 초. 말이 없는 소리에만 |

장면 안(`shots` `hits` `sounds`, film.js 의 `s.w`)에서는 **그 장면이 시작된 뒤부터** 찾고 센다. 짧은 말은 엉뚱한 곳에 걸리기 쉬우니 두 글자 이상으로 적는다.

```jsonc
{
  "one_line": "", "image": "", "cast": {}, "red": "",     // 생각을 적는 칸. 만들기에는 쓰이지 않는다
  "speed": "auto",        // 또는 1.1. auto 는 1.05~1.25
  "pause": 1,             // 남기는 쉼의 배수. 잔잔하게 1.6, 몰아치게 0.7
  "max": 179,             // 완성 길이의 위쪽 한계(초)
  "bed": "none",          // heart 심장과 낮은 울림 / drone 울림만 / warm 따뜻한 화음 / none
  "music": ["bgm.mp3", 0.12],                             // 선택. 말할 때 저절로 작아진다
  "climax": "낱말",       // heart 가 가장 빨라지는 곳
  "holds": [["낱말", 0.7]],                               // 그 말 바로 앞에 둘 침묵(완성본의 초)
  "cold": {"from": "낱말", "to": "낱말", "show": "낱말"}, // 선택. 이 부분을 먼저 틀고 되감는다. show=멈춰 보일 순간
  "thread": {"steps": ["낱말"], "close": ["낱말", "낱말$"], "open": "낱말"}, // 선택. 조여 오는 빨간 틀
  "accent_on": [["낱말", "낱말"]],                        // thread 없이 빨강을 쓰는 구간(점검용)
  "loop": "auto",         // own 이면 끝과 처음을 film.js 에서 직접 잇는다
  "scenes": [{
    "id": "ask", "says": "장면의 첫 말은 그대로…", "means": "", "stage": "", "feel": "", "turn": "",
    "at": "낱말",                                         // 선택. 비우면 says 의 첫머리에서 시작
    "over": 0.22,                                         // 선택. 다음 장면과 겹치는 시간. 기본은 컷
    "shots": [["", 360, 600, 1.5, 1.4], ["낱말", 360, 515, 1, 1.06]],  // [언제, x, y, 배율, 다음까지의 배율]. "" = 장면 시작
    "hits": [["낱말", 0.04]],                             // 화면이 쿵 하고 흔들림 + 낮은 소리
    "sounds": [["낱말", "pop", 1.2, -0.3]]                // [언제, 이름, 세기 배수, 좌우 -1~1]
  }]
}
```

소리 이름: tick click pop thud boom whoosh rise fall rumble shiver think ding sparkle paper coin glitch knock crack drip alarm sigh heart

## 자막 captions.txt

한 줄이 자막 하나. `/` 줄바꿈, `*낱말*` 굵게, 맨 앞 `!` 크게, `A:` 말하는 사람. 시각은 적지 않는다. 잘못 받아쓴 말은 여기서 고친다(글자가 조금 달라도 알아서 맞는다). 말에 없는 내용은 쓰지 않는다.

## 장면 film.js

```js
scene('ask',(t,s)=>{           // t 원음 시각, s.a 시작, s.b 끝, s.w('낱말') 이 장면에서 그 말의 시각
  const j=s.w('들어줄래');
  ground();
  who(250,GY,44,{shock:fade(t,j,j+.5,.08,.3)});
  bag(lerp(424,372,seg(t,s.a,j,'back')),GY,.66);
});
layer(t=>{...})                // 장면과 상관없이 늘 그리는 것. layer(fn,0) 은 장면 뒤에
```

첫 장면의 `s.a` 는 첫 프레임보다 0.4초 앞이다. 그래서 첫 장면에서 `pop(t,s.a)` 로 나타나는 것은 첫 화면에 이미 놓여 있고, `s.a+.4` 에 시작하는 움직임은 첫 프레임부터 보인다.

`w('낱말')` 은 전체에서 찾는다. 장면 밖(파일 맨 위)에서 여러 장면이 함께 쓸 시각을 잡을 때 쓴다. `over` 를 쓴 장면은 `s.o`(1→0)를 크기나 `alpha` 에 곱해 퇴장시킨다. 그림은 시간만의 함수여야 한다. `Math.random`, 이전 프레임의 값, 타이머를 쓰지 않는다.

## 시간 함수

| 함수 | 뜻 |
|---|---|
| `seg(t,a,b,e)` | a~b 동안 0→1. e: io 기본, in, out, back(살짝 넘침), fall(떨어짐), lin |
| `pop(t,a,b)` | a 에 튀어나와 b 에 사라지는 크기 |
| `fade(t,a,b,켜는 초,끄는 초)` | 켜졌다 꺼지는 세기. 감정에 쓴다 |
| `hopY(t,a,b,h)` | 한 번 뛰는 높이 |
| `landing(t,a)` | 착지의 아주 작은 눌림. `who` 의 `land` 에 |
| `wob(t-a,크기)` | 부딪힌 뒤 흔들림 |
| `wave(i,n,spread)` | 여럿이 차례로 반응할 늦춤 |
| `rnd(i)` | 번호마다 정해진 0~1 |
| `count(a,b,k)` | 올라가는 숫자 글 |
| `beat()` | 심장이나 박자에 맞춘 0~1 |
| `RT` | 실제로 흐르는 초. 떨림, 바람, 깜빡임처럼 말과 상관없는 움직임에만 |
| `lerp clamp` `on(t,a,b)` | |

## 공

`who(x,y,r,{...})` (x,y)=바닥에 닿는 점. 머리 꼭대기 `[x,y]` 를 돌려준다. 그 위에 물건을 얹거나 생각을 띄운다.

- 감정 0~1: `fear` 떨림·땀, `sad` 처짐, `joy` 통통, `anger` 부들·김, `shock` 놀람 선, `proud` 으쓱, `shy` 움츠림, `tired` 바램·땀
- `talk` 목소리 크기대로 들썩, `hop` 높이, `lean` 기울기(-.5~.5, r 의 배수), `land`, `c:gray(.6)` 밝기, `seed` 사람마다 다른 박자, `marks:0` 기호 끄기, `cap:(x,y,rx,ry)=>` 공 안에 그리기
- 크기: 화면의 주인공 40~60, 여럿 20~35, 무리 11~16, 얼굴 대신 마음을 크게 보일 때 120~180

`think(x,y,크기,그림,side)` 생각 풍선. 그림은 이름(`q ex dots won x ok heart star house clock bulb sheet bowl kid zz note me two broken`)이나 함수(가운데 0,0, 대략 56×40). `say(x,y,크기,'말',side)` 말풍선. 크기는 `pop(...)`.

`actor([[언제,걸리는 초,x,y,r,방식,높이],…])` 여러 곳을 옮겨 다니는 주인공. 방식 cut hop slide walk fall grow. `const m=me(t); who(m.x,m.y,m.r,{hop:m.hop,land:m.land})`.

`row(t,시작,끝,{n,y,x0,x1,r,tone,f:i=>감정})` 한 줄로 선 사람들. `grid(t,시작,끝,{c,rows,d,X,Y,r,tone,f:(i,x,y)=>감정})` 모인 사람들.

`drop` 땀·물방울, `burst(x,y,r1,r2,n,밝기)` 튀는 선.

## 물건

- 쥐는 것: `sheet(x,y,s,기울기,글)`(가운데) `coin(x,y,r,색,너비)`(가운데) `crate(x,y,s,글)` `gift(x,y,s,열림)` `phone(x,y,s,화면 그리기)` `laptop(x,y,s,화면 그리기)` `book` `letter(x,y,s,열림)` `bag` `cup(x,y,s,김,담긴 양)` `bowl` `pill`(가운데) `key`(가운데) `lock(x,y,s,열림)` `umbrella(x,y,s,펼침)` `lens(x,y,r)`(가운데)
- 시간: `clock(x,y,r,분침 각도)`(가운데) `alarm(x,y,s,울림)` `hourglass(x,y,s,0~1)` `calendar(x,y,s,글,넘김)` `candle(x,y,s,바람,불꽃)` `battery(x,y,s,남은 양)`(가운데) `sun moon(x,y,r)`(가운데)
- 뜻: `bulb(x,y,s,켜짐)` `bell(x,y,s,흔들림)`(매단 곳) `scale(x,y,s,기울기,기둥,왼쪽 그리기,오른쪽 그리기)`(축) `gear(x,y,r,회전,{label})`(가운데) `heart star(x,y,크기)`(가운데) `crown` `trophy` `megaphone(x,y,s,기울기,소리)`(가운데) `mic` `shield(x,y,s,글)`(가운데)
- 가구와 길: `podium` `desk` `chair` `bed(x,y,s,이불)` `stairs(x,y,단 수,너비,높이,k)` `ladder(x,y,높이)` `door(x,y,s,열림,글)` `wall(x,y,너비,높이,k)` `cage(x,y,너비,높이,k)` `pit(x,y,너비,깊이)` `rope(x1,y1,x2,y2,처짐)` `seesaw(x,y,기울기,길이)`(양 끝 자리를 돌려줌)
- 곳: `house(x,y,s,불)` `city(x,y,s,불 켜진 비율)` `tree(x,y,s,자람,앙상)` `mountain(x,y,너비,높이)` `dome` `temple(x,y,s,글,1→0 무너짐)` `shop(x,y,s,간판)` `road(x,y,너비,높이)` `car(x,y,s,바퀴)` `boat` `waves(y,높이,빠르기)` `cloud(x,y,s,비)`(가운데)
- 표: `bars(x,y,[0~1],{w,gap,h,k,tone,names,vals})` `graph(x,y,너비,높이,함수,k)`(끝점을 돌려줌) `net(점들,k)`
- 힘: `spot(x,y,r,밝기,위x,위y)` `rings(x,y,세기,반지름)` `voiceRings` `wind(k)` `rain(k)` `snow(k)` `speed(k)` `cracks(x,y,R,k)` `arrow(x1,y1,x2,y2,k)` `looming(x,y,r,k)` `scribble(x,y,R,k)`
- 직접 그리기: `ol(()=>P(x,y,…)또는 g.rect(...),{c,w,fill,dash})` 검은 속+흰 선, `line` `curve` `disc` `ring` `rr`, `text(글,x,y,크기)` `label`(검은 테두리), `at(x,y,s,회전,()=>…)` `alpha(밝기,()=>…)`
- 변신: `morph(OUT.circle(80),OUT.house(160),k,x,y)` OUT: circle box house tri star heart drop arrow sheet door bar cloud

## 국기·로고·지도

먼저 `fetch.mjs` 로 받는다(결과는 프로젝트의 `art.js`, 화면에서는 회색조).

```
node scripts/fetch.mjs 폴더 flag kr us un
node scripts/fetch.mjs 폴더 land "Japan" "France"
node scripts/fetch.mjs 폴더 logo 이름 https://…/logo.svg --white
```

`flag('kr',x,y,너비,s)`(왼쪽 위) `flagpole(x,y,높이,너비,s,'kr')` `logo('이름',x,y,높이)`(가운데) `land('Japan',x,y,크기)`(가운데, 'Korea' 는 들어 있음) `spotOn('Japan',x,y,크기,경도,위도)` → 좌표, `place('이름',x,y,s)` 점과 지명.
`const p=world({u,lon,lat,hot:(경도,위도)=>0~1})` u=0 지구본, 1 펼친 지도. `p(경도,위도)` → 화면 좌표. `link(a,b,k)` 두 곳을 잇는 선.
한국의 `land` 에는 울릉도와 독도가 함께 찍힌다. 국경이 다투어지는 곳은 지도를 키우지 말고 점으로 보인다.

## 흔한 실수

- **"말에서 못 찾음"** `says` 의 첫머리나 낱말이 captions.txt 와 다르다. `#2` 는 장면 시작부터 센다.
- **장면이 바뀔 때 깜빡인다** 다음 장면이 `pop` 으로만 시작해 첫 프레임이 비어 있다. 하나는 처음부터 놓아 둔다.
- **공이 두 개로 겹쳐 보인다** `over` 를 쓴 두 장면에서 공의 자리가 다르다. `over` 를 뺀다.
- **떨어지는 물건이 말보다 늦다** `seg(t, 낱말-.34, 낱말, 'fall')` 처럼 낱말에 닿게 한다.
- **확대했더니 글자가 커졌다** 카메라 배율이 글자에도 곱해진다. 지도 위 이름은 15~20 으로 적는다.
- **물건 뒤가 비친다** `fill:null` 을 주지 않은 `ol` 은 속이 검다. 겹치는 순서는 나중에 그린 것이 앞이다.
