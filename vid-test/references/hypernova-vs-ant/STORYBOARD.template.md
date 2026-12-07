---
format: 1080x1920
duration: 11.3s
message: "{A} vs {B}: 약자가 한 방 먹이지만 {A}의 필살기 {ULT}에 압살당한다"
arc: 대치 → 선빵 → 빌드업 → 락온 → 필살기 몽타주 → 처치 → 화이트아웃 → 승리 선언 → 홀드
audience: 유튜브 쇼츠 / 틱톡 / 릴스
reference: references/hypernova-vs-ant/reference.mp4
config: battle.config.json
---

<!-- {A},{B},{ULT},{DMG},{COLOR1},{COLOR2},{MOTIF} 를 battle.config.json 값으로 바꿔 쓴다. 타이밍은 레퍼런스 기준. -->

## Frame 1 — 대치·차징
- duration: 1.7s
- transition_in: cut
- scene: 아레나 안, {A}가 회전하며 들어 올려지고 {COLOR1}/{COLOR2} 소용돌이 트레일이 퍼진다. {B}는 정지.
- reads: VS 헤더와 두 이름 (0–1.0s); {A}에서 기운이 퍼진다 (0.4–1.7s)
- sound: 낮은 앰비언트, 거의 무음

## Frame 2 — 선빵
- duration: 0.1s
- transition_in: cut
- scene: {B}의 공격, {A} HP 배지 100→{100-DMG}, 흰 스파크
- reads: 숫자가 깎인다 (1.7–1.8s)
- sound: 작은 타격음

## Frame 3 — 빌드업
- duration: 1.3s
- scene: 트레일이 아레나를 채우며 회전, {A} 카드 {ULT} 게이지 0→99%
- reads: 게이지가 차오른다 (1.8–3.1s)
- sound: 라이저 상승

## Frame 4 — 락온
- duration: 0.37s
- scene: {A} 배지 흰 섬광+렌즈 플레어, {B}에 빨간 조준 링, 위·아래 네온 바 슬라이드 인
- reads: 조준 (3.1–3.47s)
- sound: 차징 "위잉", 3.3s 드롭

## Frame 5 — 필살기 몽타주
- duration: 1.73s
- transition_in: cut
- scene: 2–3프레임 하드컷 6–8종: 집중선 → {B} 포털 클로즈업 → X자 참격 → 집중선 폭발 → 나선 → 백색 구체. 모티프: {MOTIF}. 색수차, 셰이크.
- reads: 압도적 공격 (3.47–5.2s)
- sound: 임팩트 연타

## Frame 6 — 처치
- duration: 0.55s
- scene: X자 광선 폭발, {B} HP 0/100
- reads: {B} HP 0 (5.2–5.75s)
- sound: 피크 임팩트

## Frame 7 — 여파
- duration: 2.0s
- scene: 성운 배경 + 방사형 빛줄기, 링 쇼크웨이브 반복
- sound: 에너지 유지

## Frame 8 — 화이트아웃
- duration: 0.5s
- scene: 전체 흰 섬광, {B} 카드 사라짐
- sound: 감쇠

## Frame 9 — 승리 선언
- duration: 1.5s
- scene: "{A}" (하늘색) / "WINS!" (흰색, 크게) 펀치 인, 배경 0.2–0.3초 플래시 컷
- reads: "{A} WINS!" (8.25–9.75s)
- sound: 잔향

## Frame 10 — 엔딩 홀드
- duration: 1.55s
- scene: 검은 아레나로 복귀, {A} 승리 포즈 + 트레일 링, 타이틀 유지
- sound: 패드 페이드아웃
