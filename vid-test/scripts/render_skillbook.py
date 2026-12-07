"""skills.json -> SKILLBOOK.md. 사용: python scripts/render_skillbook.py characters/blue-drum-sovereign"""
import json, sys, pathlib
from collections import Counter
d = pathlib.Path(sys.argv[1]); s = json.loads((d / "skills.json").read_text())
c, st, sk = s["character"], s["standards"], s["skills"]
o = [f"# {c['name_ko']} ({c['name_hanja']}) · {c['name_en']} 스킬북", "",
     "> `skills.json`에서 자동 생성. 수정은 JSON에서 하고 `python scripts/render_skillbook.py " + str(d) + "` 실행.", "",
     f"![대제]({c['sprite']}) ![드럼통]({c['relic']})", "",
     f"**권위:** {' · '.join(c['authority'])}", "", c["lore"], "",
     "## 연출 표준", "", "| 등급 | 화면 떨림 | 색 대비 | 충격 |", "|---|---|---|---|"]
for i in range(1, 6):
    o.append(f"| {i} | {st['shake'][f'S{i}']} | {st['contrast'][f'C{i}']} | {st['impact'][f'I{i}']} |")
o += ["", "**스킬 등급:** " + " / ".join(f"{k} {v}" for k, v in st["tiers"].items()), "",
      "**범위 척도:** " + " → ".join(st["range_scale"]), "", f"**시전 텍스트:** {st['cast_text']}", "",
      "## 스킬 목록", "", "| ID | 계열 | 등급 | 이름 | 범위 | 떨림/대비/충격 | 길이 |", "|---|---|---|---|---|---|---|"]
for k in sk:
    sc = k["screen"]
    o.append(f"| {k['id']} | {k['family']} | {k['tier']} | {k['name_ko']} ({k['name_en']}) | {k['range']} | {sc['shake']} / {sc['contrast']} / {sc['impact']} | {k['duration_s']}s |")
fam = Counter(k["family"] for k in sk); tier = Counter(k["tier"] for k in sk)
o += ["", f"총 {len(sk)}개 · " + ", ".join(f"{f} {n}" for f, n in fam.items()) + " · " + ", ".join(f"{t} {n}" for t, n in sorted(tier.items())), ""]
cur = None
for k in sk:
    if k["family"] != cur:
        cur = k["family"]; o += [f"## {cur}", ""]
    sc = k["screen"]
    o += [f"### {k['id']} {k['name_ko']} · {k['name_en']} `{k['tier']}`", "",
          f"- **드럼통의 역할:** {k['drum_role']}", f"- **형태:** {k['form']}", f"- **범위:** {k['range']}",
          f"- **발동:** {k['trigger']}", f"- **효과:** {k['effect']}",
          f"- **화면:** 떨림 {sc['shake']} · 대비 {sc['contrast']} · 충격 {sc['impact']} · {k['duration_s']}초",
          f"- **시전 텍스트 위치:** {k['cast_text_at']}", f"- **결과:** {k['outcome']}", ""]
o += ["## 대결 슬롯 배치", ""]
for k, v in s["battle_slots"].items():
    if k.startswith("_"): continue
    o.append(f"- **{k}:** " + (", ".join(v) if isinstance(v, list) else v))
(d / "SKILLBOOK.md").write_text("\n".join(o) + "\n"); print("ok", len(sk), dict(fam), dict(tier))
