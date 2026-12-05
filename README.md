# Champions Deck Lab (웹판)

포켓몬 챔피언스용 비공식 **팬 메이드** 도구입니다. 레귤레이션 M-D. 사용 순위·대회 파티 데이터는 매일 자동으로 새로 받아 업데이트됩니다.

- **파티 메이커**: 싱글 최강 파티(싱글 사용 순위 30위 이내 조합)·더블 최강 파티(현재 레귤레이션 실제 대회에서 승률 좋은 파티), 싱글·더블 랜덤 파티, 파티 저장(이 브라우저에 저장해 나중에 다시 보기·배틀에 불러오기·txt 파일로 내보내기), 추천 선출, 운영 가이드, 랜덤 샘플 세트와 세트별 설명
- **싱글·더블 배틀 데이터**: 사용 순위, 포켓몬별 기술·도구·특성·성격·SP 배분 채용률, 함께 쓰인 포켓몬
- **데미지 계산기**: Lv.50 · 챔피언스 SP 기준, 메가진화 자동 전환
- **배틀 시뮬레이터**: 배틀 화면에서 기술을 눌러 실제로 HP를 깎아 보기 (난수·급소·날씨·필드·랭크·상태 반영), 파티 6마리 교체, 상대 파티 랜덤·최강 파티

웹에서 바로 쓰기: https://cjhhsa-glitch.github.io/champions-deck-lab/

블로그 글에 넣는 법: 글 편집에서 HTML 보기로 바꾸고 아래를 붙여넣습니다.

```html
<div id="cdl-app"></div>
<img src="data:image/gif;base64," alt="" style="display:none" onerror="if(!window.cdlLoaded){window.cdlLoaded=1;var L=function(u){var s=document.createElement('script');s.src=u;document.body.appendChild(s);};fetch('https://api.github.com/repos/cjhhsa-glitch/champions-deck-lab/commits/main?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.json();}).then(function(j){L(j.sha?'https://cdn.jsdelivr.net/gh/cjhhsa-glitch/champions-deck-lab@'+j.sha+'/cdl.js':'https://cjhhsa-glitch.github.io/champions-deck-lab/cdl.js');},function(){L('https://cjhhsa-glitch.github.io/champions-deck-lab/cdl.js');});}">
```

글을 열 때마다 GitHub에서 최신 커밋을 캐시 없이 확인해 그 버전을 불러오므로, 저장소에 올리는 즉시 블로그에 반영됩니다(글 수정 불필요).

## 데이터 출처

- 사용 순위·세트·채용률: Battle data provided by Pokémon Champions Battle Data (https://championsbattledata.com, 비공식, 매일 자동 갱신)
- 참가 가능 포켓몬·도구 목록: 공식 공지 https://champions-news.pokemon-home.com/ko/page/884.html · https://champions-news.pokemon-home.com/ko/page/878.html
- 기술·특성·도구 이름과 설명, 포켓몬·도구 그림: PokeAPI (https://pokeapi.co)
- 현시점 최강 파티(실제 대회 파티·성적): Limitless (https://play.limitlesstcg.com) 공개 대회 결과(승률 65% 이상 · 5판 이상, 매일 자동 갱신)

세트는 사용률 상위 항목을 묶은 예시이며 공식 덱이 아닙니다. Pokémon 및 관련 명칭의 권리는 각 권리자에게 있습니다.

## 자동 업데이트

`.github/workflows/update-data.yml` 이 매일 04:17(한국 시간)에 `build/update.js` 를 실행합니다.

1. 배틀 데이터(index·포켓몬별 사용률)와 Limitless 대회 파티를 새로 받음 — 지난번과 같으면 여기서 끝
2. `build/gen.ps1` 로 로스터·세트, `build/build-web.js` 로 `cdl.js` 를 다시 만듦
3. 헤드리스 크롬으로 `CDL.selfTest()` 를 돌려 **PASS일 때만** 커밋 → 블로그는 다음 방문부터 새 데이터
4. 받기·만들기·시험 중 하나라도 실패하면 아무것도 올리지 않음(사이트는 이전 데이터 그대로)

손으로 돌리기: GitHub의 Actions 탭 → "데이터 자동 업데이트" → Run workflow, 또는 `node build/update.js --force`.
레귤레이션이 바뀌면 `build/fetch-teams.js` 의 `REG`·`SINCE` 를 고쳐야 합니다.
