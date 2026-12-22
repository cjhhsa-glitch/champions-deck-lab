param([string]$Dir = $PSScriptRoot)
$ErrorActionPreference = 'Stop'

function Get-Roster($f) { $h = Get-Content $f -Raw -Encoding UTF8; $m = [regex]::Match($h, 'const pokemons = (\[.*?\]);'); return ($m.Groups[1].Value | ConvertFrom-Json) }
function Get-Items($f) { $h = Get-Content $f -Raw -Encoding UTF8; return @([regex]::Matches($h, '<p>・(.*?)</p>') | ForEach-Object { [System.Net.WebUtility]::HtmlDecode($_.Groups[1].Value) }) }
function Norm($s) { return (($s -replace '[^A-Za-z0-9]', '').ToLowerInvariant()) }

$koRoster = Get-Roster "$Dir\ko-pokemon.html"
$enRoster = Get-Roster "$Dir\en-pokemon.html"
$enByKey = @{}; foreach ($e in $enRoster) { $enByKey[$e[0]] = $e[2] }

$idx = Get-Content "$Dir\index.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$byName = @{}; $byId = @{}; $byShowdownName = @{}
foreach ($p in $idx.pokemon) { $byName[$p.name] = $p; $byId[$p.showdownId] = $p; $byShowdownName[$p.showdownName] = $p; $byShowdownName[$p.battleName] = $p }

$manual = @{
  '0026-001'='raichualola'; '0038-001'='ninetalesalola'; '0053-001'='persianalola'; '0059-001'='arcaninehisui';
  '0080-002'='slowbrogalar'; '0128-001'='taurospaldeacombat'; '0128-002'='taurospaldeablaze'; '0128-003'='taurospaldeaaqua';
  '0157-001'='typhlosionhisui'; '0199-001'='slowkinggalar'; '0479-000'='rotom'; '0479-001'='rotomheat'; '0479-002'='rotomwash';
  '0479-003'='rotomfrost'; '0479-004'='rotomfan'; '0479-005'='rotommow'; '0503-001'='samurotthisui'; '0571-001'='zoroarkhisui';
  '0618-001'='stunfiskgalar'; '0658-001'='greninjabond'; '0666-018'='vivillonfancy'; '0670-005'='floetteeternal';
  '0678-000'='meowstic'; '0678-001'='meowsticf'; '0706-001'='goodrahisui'; '0711-000'='gourgeist'; '0711-001'='gourgeistsmall';
  '0711-002'='gourgeistlarge'; '0711-003'='gourgeistsuper'; '0713-001'='avalugghisui'; '0724-001'='decidueyehisui';
  '0745-000'='lycanroc'; '0745-001'='lycanrocmidnight'; '0745-002'='lycanrocdusk'; '0849-000'='toxtricity'; '0849-001'='toxtricitylowkey';
  '0876-000'='indeedee'; '0876-001'='indeedeef'; '0902-000'='basculegion'; '0902-001'='basculegionf'; '0978-000'='tatsugiri';
  '0978-001'='tatsugiridroopy'; '0978-002'='tatsugiristretchy'; '0925-001'='mausholdfour'; '0931-002'='squawkabillyyellow'
}

# ---- PokeAPI name tables (9 = English, 3 = Korean) ----
function Get-NameMap($file, $idCol) {
  $rows = Import-Csv "$Dir\$file" -Encoding UTF8
  $en = @{}; $ko = @{}
  foreach ($r in $rows) { if ($r.local_language_id -eq '9') { $en[$r.$idCol] = $r.name } elseif ($r.local_language_id -eq '3') { $ko[$r.$idCol] = $r.name } }
  $map = @{}; foreach ($k in $en.Keys) { if ($ko.ContainsKey($k)) { $map[(Norm $en[$k])] = $ko[$k] } }
  return @{ map = $map; enToId = (& { $t = @{}; foreach ($k in $en.Keys) { $t[(Norm $en[$k])] = $k }; $t }) }
}
$moveNames = Get-NameMap 'move_names.csv' 'move_id'
$abilityNames = Get-NameMap 'ability_names.csv' 'ability_id'
$itemNamesApi = Get-NameMap 'item_names.csv' 'item_id'
$moveClass = @{}; $moveMeta = @{}; $typeEn = @{ '1'='Normal'; '2'='Fighting'; '3'='Flying'; '4'='Poison'; '5'='Ground'; '6'='Rock'; '7'='Bug'; '8'='Ghost'; '9'='Steel'; '10'='Fire'; '11'='Water'; '12'='Grass'; '13'='Electric'; '14'='Psychic'; '15'='Ice'; '16'='Dragon'; '17'='Dark'; '18'='Fairy' }
foreach ($r in (Import-Csv "$Dir\moves.csv")) { $moveClass[$r.id] = $r.damage_class_id; $moveMeta[$r.id] = @($typeEn[$r.type_id], $(if ($r.power) { $r.power } else { '0' }), $(if ($r.accuracy) { $r.accuracy } else { '0' }), $r.priority, $r.damage_class_id) }  # 1 status 2 physical 3 special
# 챔피언스에서 본가와 다른 기술 값 (champions.json)
$champ = (Get-Content "$Dir\champions.json" -Raw -Encoding UTF8 | ConvertFrom-Json).moves
foreach ($cp in $champ.PSObject.Properties) { $cid = $moveNames.enToId[$cp.Name]; if (-not $cid) { continue }; $cv = $cp.Value; if ($cv.type) { $moveMeta[$cid][0] = $cv.type }; if ($cv.power) { $moveMeta[$cid][1] = [string]$cv.power }; if ($cv.acc) { $moveMeta[$cid][2] = [string]$cv.acc } }
function Move-Meta($n) { $k = Norm $n; if ($moveNames.enToId.ContainsKey($k)) { return ($moveMeta[$moveNames.enToId[$k]] -join ',') }; return 'Normal,0,0,0,1' }
$rowsCache = @{}
function Get-Rows($sid, $folder = 'rows') { $ck = "$folder/$sid"; if (-not $rowsCache.ContainsKey($ck)) { $rowsCache[$ck] = @(Get-Rows0 $sid $folder) }; return ,$rowsCache[$ck] }
function Get-Rows0($sid, $folder) { $f ="$Dir\$folder\$sid.json"; if (-not (Test-Path $f)) { return @() }; $y = Get-Content $f -Raw -Encoding UTF8 | ConvertFrom-Json; if ($y.rows) { return @($y.rows) }; if ($y.daily) { return @($y.daily[0].rows) }; return @() }
function Pct($rows, $cat, $name) { $r = $rows | Where-Object { $_.category -eq $cat -and $_.name -eq $name } | Select-Object -First 1; if ($r) { return [string]$r.percentage_value }; return '-1' }
function SpPct($rows, $sp) { $r = $rows | Where-Object { $_.category -eq 'stat_points' -and [int]$_.hp_points -eq $sp[0] -and [int]$_.attack_points -eq $sp[1] -and [int]$_.defense_points -eq $sp[2] -and [int]$_.sp_atk_points -eq $sp[3] -and [int]$_.sp_def_points -eq $sp[4] -and [int]$_.speed_points -eq $sp[5] } | Select-Object -First 1; if ($r) { return [string]$r.percentage_value }; return '-1' }
$moveTarget = @{}; foreach ($r in (Import-Csv "$Dir\moves.csv")) { $moveTarget[$r.id] = $r.target_id }
function Is-Spread($n) { $k = Norm $n; if (-not $moveNames.enToId.ContainsKey($k)) { return $false }; $id = $moveNames.enToId[$k]; return (($moveTarget[$id] -eq '9' -or $moveTarget[$id] -eq '11') -and $moveClass[$id] -ne '1') }
$statIdx = @{ 'atk'=1; 'def'=2; 'spa'=3; 'spd'=4; 'spe'=5 }

$koItems = Get-Items "$Dir\ko-item.html"; $enItems = Get-Items "$Dir\en-item.html"
$itemOfficial = @{}; for ($i = 0; $i -lt $enItems.Count; $i++) { $itemOfficial[(Norm $enItems[$i])] = $koItems[$i] }

$natures = @{
  'Hardy'=@('노력','',''); 'Lonely'=@('외로움','atk','def'); 'Brave'=@('용감','atk','spe'); 'Adamant'=@('고집','atk','spa'); 'Naughty'=@('개구쟁이','atk','spd');
  'Bold'=@('대담','def','atk'); 'Docile'=@('온순','',''); 'Relaxed'=@('무사태평','def','spe'); 'Impish'=@('장난꾸러기','def','spa'); 'Lax'=@('촐랑','def','spd');
  'Timid'=@('겁쟁이','spe','atk'); 'Hasty'=@('성급','spe','def'); 'Serious'=@('성실','',''); 'Jolly'=@('명랑','spe','spa'); 'Naive'=@('천진난만','spe','spd');
  'Modest'=@('조심','spa','atk'); 'Mild'=@('의젓','spa','def'); 'Quiet'=@('냉정','spa','spe'); 'Bashful'=@('수줍음','',''); 'Rash'=@('덜렁','spa','spd');
  'Calm'=@('차분','spd','atk'); 'Gentle'=@('얌전','spd','def'); 'Sassy'=@('건방','spd','spe'); 'Careful'=@('신중','spd','spa'); 'Quirky'=@('변덕','','')
}

$missing = New-Object System.Collections.Generic.List[string]
function Ko-Move($n) { $k = Norm $n; if ($moveNames.map.ContainsKey($k)) { return $moveNames.map[$k] }; $missing.Add("move:$n"); return $n }
$abilityKoExtra = @{ 'specialorder' = '특상' }   # 챔피언스 신규 특성 (PokeAPI에 한국어명 없음, 게임 표기)
function Ko-Ability($n) { $k = Norm $n; if ($abilityNames.map.ContainsKey($k)) { return $abilityNames.map[$k] }; if ($abilityKoExtra.ContainsKey($k)) { return $abilityKoExtra[$k] }; $missing.Add("ability:$n"); return $n }
function Ko-Item($n) { $k = Norm $n; if ($itemOfficial.ContainsKey($k)) { return $itemOfficial[$k] }; if ($itemNamesApi.map.ContainsKey($k)) { return $itemNamesApi.map[$k] }; $missing.Add("item:$n"); return $n }
function Move-Class($n) { $k = Norm $n; if ($moveNames.enToId.ContainsKey($k)) { return $moveClass[$moveNames.enToId[$k]] }; return '0' }

$hazard = 'stealthrock','spikes','toxicspikes','stickyweb'
$pivot = 'uturn','voltswitch','flipturn','partingshot','teleport','chillyreception','shedtail'
$setup = 'swordsdance','dragondance','nastyplot','calmmind','bulkup','quiverdance','shellsmash','irondefense','curse','bellydrum','coil','shiftgear','tidyup','victorydance','agility','rockpolish','tailglow','geomancy','workup','growth','autotomize','cottonguard','acidarmor','amnesia','filletaway','clangoroussoul','noretreat'
$recovery = 'recover','roost','slackoff','softboiled','moonlight','morningsun','synthesis','strengthsap','wish','rest','shoreup','milkdrink','healorder','junglehealing','lifedew','painsplit'
$status = 'willowisp','toxic','thunderwave','yawn','spore','sleeppowder','hypnosis','glare','nuzzle','stunspore','encore','taunt'
$removal = 'rapidspin','defog','mortalspin','courtchange'
$weatherAb = @{ 'drought'='sun'; 'drizzle'='rain'; 'sandstream'='sand'; 'snowwarning'='snow'; 'orichalcumpulse'='sun' }
$weatherMv = @{ 'sunnyday'='sun'; 'raindance'='rain'; 'sandstorm'='sand'; 'snowscape'='snow'; 'chillyreception'='snow' }
$abuserAb = @{ 'chlorophyll'='sun'; 'solarpower'='sun'; 'flowergift'='sun'; 'protosynthesis'='sun'; 'swiftswim'='rain'; 'raindish'='rain'; 'hydration'='rain'; 'sandrush'='sand'; 'sandforce'='sand'; 'sandveil'='sand'; 'slushrush'='snow'; 'icebody'='snow'; 'snowcloak'='snow' }

function Get-SummaryD($p) {
  $bs = $p.summary.battleSummary
  if ($bs.Current.Doubles -and $bs.Current.Doubles.values -and $bs.Current.Doubles.values.move) { return @{ s = $bs.Current.Doubles; src = 'D' } }
  foreach ($season in $idx.battleDataFolders) { $x = $bs.$season.Doubles; if ($x -and $x.values -and $x.values.move) { return @{ s = $x; src = "D-$season" } } }
  return $null
}
function Get-Summary($p) {
  $bs = $p.summary.battleSummary
  if ($bs.Current.Singles -and $bs.Current.Singles.values -and $bs.Current.Singles.values.move) { return @{ s = $bs.Current.Singles; src = 'S' } }
  foreach ($season in $idx.battleDataFolders) {
    $x = $bs.$season.Singles; if ($x -and $x.values -and $x.values.move) { return @{ s = $x; src = "S-$season" } }
  }
  if ($bs.Current.Doubles -and $bs.Current.Doubles.values -and $bs.Current.Doubles.values.move) { return @{ s = $bs.Current.Doubles; src = 'D' } }
  return $null
}

function Parse-Spread($str) {
  $m = [regex]::Match($str, 'HP (\d+) / Atk (\d+) / Def (\d+) / SpA (\d+) / SpD (\d+) / Spe (\d+)')
  if (-not $m.Success) { return $null }
  return @([int]$m.Groups[1].Value, [int]$m.Groups[2].Value, [int]$m.Groups[3].Value, [int]$m.Groups[4].Value, [int]$m.Groups[5].Value, [int]$m.Groups[6].Value)
}
function Spread-Style($sp) { if ($sp[1] -ge 16 -and $sp[1] -ge $sp[3]) { return 'P' }; if ($sp[3] -ge 16) { return 'X' }; return 'D' }

$fakeout = 'fakeout','firstimpression'
$redirect = 'followme','ragepowder','spotlight'
$tailwind = 'tailwind','icywind','electroweb','thunderwave','bulldoze','rocktomb','glare','nuzzle'
$protect = 'protect','detect','spikyshield','kingsshield','banefulbunker','silktrap','burningbulwark','obstruct'
$out = New-Object System.Collections.Generic.List[string]
# 메가스톤 → 주인 전국도감 번호 (calc-extra #STONES, 계산기와 같은 대응표)
$stoneDex = @{}; $stSec = ''
foreach ($l in (Get-Content "$Dir\calc-extra.txt" -Encoding UTF8)) { if ($l.StartsWith('#')) { $stSec = $l; continue }; if ($stSec -eq '#STONES') { $stF = $l -split '\|'; $stoneDex[$stF[0]] = $stF[1] } }
$usedAb = @{}; $usedMv = @{}; $usedIt = @{}
$report = New-Object System.Collections.Generic.List[string]

# 세트 생성 (싱글·더블 공통). 호출한 쪽의 $p, $prim, $koName, $types 를 사용
$buildSets = {
  param($sum, $rows, $fmt)
  $s = $sum.s; $v = $s.values
  $items = @($v.held_item); $abilities = @($v.ability); $natList = @($v.stat_alignment); $spreads = New-Object System.Collections.Generic.List[object]; foreach ($spStr in @($v.stat_points)) { $ps = Parse-Spread $spStr; if ($ps) { $spreads.Add([int[]]$ps) } }; $moves = @($v.move)
  # 메가스톤은 그 종의 기본 폼만 쓸 수 있음. 원본은 지역 폼(알로라 라이츄 등)에도 같은 종의 메가 폼을 붙여 주고,
  # 남의 스톤을 든 기록(앱솔+루카리오나이트Z 0.0% 등)도 섞여 있음 → 못 쓰는 스톤은 메가로 만들지 않고 도구 후보에서도 뺌
  $regional = "$($prim.form_kind)" -match '^(Alolan|Galarian|Hisuian|Paldean)'
  $megaForms = @($p.summary.forms | Where-Object { $_.form_kind -like 'Mega*' -and -not $regional })
  $isStone = { param($it) return ((Ko-Item $it) -match '나이트[XYZ]?$') }
  $items = @($items | Where-Object { -not (& $isStone $_) -or ($megaForms.Count -gt 0 -and $stoneDex[(Norm $_)] -eq $dex) })
  $chosen = @()
  if ($items.Count -gt 0) { $chosen += $items[0]; $alt = $items | Select-Object -Skip 1 | Where-Object { (& $isStone $_) -ne (& $isStone $items[0]) } | Select-Object -First 1; if (-not $alt -and $items.Count -gt 1) { $alt = $items[1] }; if ($alt) { $chosen += $alt } } else { $chosen += '' }
  $sets = @()
  foreach ($it in $chosen) {
    $form = $prim; $isMega = $false; $formKo = $koName; $formTypes = $types
    if ($it -and (& $isStone $it)) {
      $suf = ''; $mm = [regex]::Match((Ko-Item $it), '나이트([XYZ]?)$'); if ($mm.Success) { $suf = $mm.Groups[1].Value }
      $cand = $megaForms | Where-Object { if ($suf -eq 'Z') { $_.form_kind -eq 'Mega Z' } elseif ($suf) { $_.title -like "* $suf" } else { $_.form_kind -eq 'Mega' } } | Select-Object -First 1
      if ($cand) { $form = $cand; $isMega = $true; $baseKo = ($koName -replace ' \(.*\)$', ''); $formKo = "메가$baseKo$suf"; $formTypes = ($cand.types -join '/') }
    }
    $pref = 'D'; if ([int]$form.attack -ge [int]$form.sp_attack * 1.1) { $pref = 'P' } elseif ([int]$form.sp_attack -ge [int]$form.attack * 1.1) { $pref = 'X' }
    $sp = $null
    foreach ($cand2 in $spreads) { $st = Spread-Style $cand2; if ($pref -eq 'D' -or $st -eq $pref -or $st -eq 'D') { $sp = $cand2; break } }
    if (-not $sp -and $spreads.Count -gt 0) { $sp = $spreads[0] }
    if (-not $sp) { $sp = [int[]](32, 0, 17, 0, 17, 0) }
    $style = Spread-Style $sp
    $nat = $null
    foreach ($n in $natList) { if (-not $natures.ContainsKey($n)) { continue }; $dd = $natures[$n][2]; $u = $natures[$n][1]
      if ($style -eq 'P' -and $dd -eq 'atk') { continue }; if ($style -eq 'X' -and $dd -eq 'spa') { continue }
      if ($style -eq 'P' -and $u -eq 'spa') { continue }; if ($style -eq 'X' -and $u -eq 'atk') { continue }
      $nat = $n; break }
    if (-not $nat -and $natList.Count -gt 0) { $nat = $natList[0] }
    if (-not $nat) { $nat = 'Serious' }
    $noStatus = ($it -match '^Choice' -or $it -eq 'Assault Vest')
    $usable = @($moves | Where-Object { (-not $noStatus) -or ((Move-Class $_) -ne '1') -or (((Norm $_) -eq 'trick') -and ($it -match '^Choice')) })
    if ($usable.Count -eq 0) { $usable = $moves }
    $picked = @(); $skipped = @()
    foreach ($mv in $usable) { $c = Move-Class $mv; if (($style -eq 'P' -and $c -eq '3') -or ($style -eq 'X' -and $c -eq '2')) { $skipped += $mv } else { $picked += $mv }; if ($picked.Count -ge 4) { break } }
    foreach ($mv in $skipped) { if ($picked.Count -ge 4) { break }; $picked += $mv }
    $picked = @($picked | Select-Object -Unique | Select-Object -First 4)
    $ab = if ($abilities.Count -gt 0) { Ko-Ability $abilities[0] } else { '' }
    if ($isMega -and $form.abilities) { $megaAbEn = (($form.abilities -split '\|')[0]); $megaAb = Ko-Ability $megaAbEn; if ($megaAb -eq $megaAbEn -and $megaAbEn -match '[A-Za-z]') { $megaAb = "$megaAbEn(한국어명 미확인)" }; if ($megaAb -ne $ab) { $ab = "$ab→$megaAb" } }
    $tags = New-Object System.Collections.Generic.List[string]
    $ids = $picked | ForEach-Object { Norm $_ }
    if ($ids | Where-Object { $hazard -contains $_ }) { $tags.Add('H') }
    if ($ids | Where-Object { $pivot -contains $_ }) { $tags.Add('P') }
    if ($ids | Where-Object { $setup -contains $_ }) { $tags.Add('S') }
    if ($ids | Where-Object { $recovery -contains $_ }) { $tags.Add('R') }
    if ($ids -contains 'trickroom') { $tags.Add('T') }
    if ($ids | Where-Object { $status -contains $_ }) { $tags.Add('V') }
    if ($ids | Where-Object { $removal -contains $_ }) { $tags.Add('X') }
    if ($ids | Where-Object { $fakeout -contains $_ }) { $tags.Add('F') }
    if ($ids | Where-Object { $redirect -contains $_ }) { $tags.Add('Y') }
    if ($ids | Where-Object { $tailwind -contains $_ }) { $tags.Add('Q') }
    if ($ids | Where-Object { $protect -contains $_ }) { $tags.Add('K') }
    if ($picked | Where-Object { Is-Spread $_ }) { $tags.Add('G') }
    $abN = if ($abilities.Count -gt 0) { Norm $abilities[0] } else { '' }
    if ($abN -eq 'intimidate' -or ($isMega -and $form.abilities -and (Norm (($form.abilities -split '\|')[0])) -eq 'intimidate')) { $tags.Add('I') }
    $wx = ''; if ($weatherAb.ContainsKey($abN)) { $wx = $weatherAb[$abN] } else { foreach ($i2 in $ids) { if ($weatherMv.ContainsKey($i2)) { $wx = $weatherMv[$i2]; break } } }
    if ($wx) { $tags.Add("W$wx") }
    if ($abuserAb.ContainsKey($abN)) { $tags.Add("A" + $abuserAb[$abN]) }
    if ($it -match '^Choice') { $tags.Add('C') }
    if ($it -eq 'Focus Sash') { $tags.Add('L') }
    foreach ($mv in $picked) { $usedMv[$mv] = Move-Class $mv }; if ($it) { $usedIt[$it] = (Ko-Item $it) }; if ($abilities.Count -gt 0) { $usedAb[$abilities[0]] = 1 }; if ($isMega -and $form.abilities) { $usedAb[(($form.abilities -split '\|')[0])] = 1 }
    $moveKo = ($picked | ForEach-Object { Ko-Move $_ }) -join '/'
    $itemKo = if ($it) { Ko-Item $it } else { '' }
    $key = New-Object System.Collections.Generic.List[string]
    foreach ($pair in @(@('H', $hazard), @('P', $pivot), @('S', $setup), @('R', $recovery), @('T', @('trickroom')), @('V', $status), @('X', $removal), @('F', $fakeout), @('Y', $redirect), @('Q', $tailwind), @('K', $protect))) {
      $hit = $picked | Where-Object { $pair[1] -contains (Norm $_) } | Select-Object -First 1
      if ($hit) { $key.Add($pair[0] + '=' + (Ko-Move $hit)) }
    }
    $mvMeta = ($picked | ForEach-Object { (Move-Meta $_) + ',' + (Pct $rows 'move' $_) }) -join '~'
    $pcts = @($(if ($abilities.Count -gt 0) { Pct $rows 'ability' $abilities[0] } else { '-1' }), $(if ($it) { Pct $rows 'held_item' $it } else { '-1' }), (Pct $rows 'stat_alignment' $nat), (SpPct $rows $sp)) -join ','
    $fst = "$($form.hp),$($form.attack),$($form.defense),$($form.sp_attack),$($form.sp_defense),$($form.speed)"
    $nu = -1; $nd = -1; if ($natures[$nat][1]) { $nu = $statIdx[$natures[$nat][1]]; $nd = $statIdx[$natures[$nat][2]] }
    $sets += ("{0}^{1}^{2}^{3}^{4}^{5}^{6}^{7}^{8}^{9}^{10}^{11}^{12}^{13}^{14}" -f $formKo, $formTypes, $ab, $itemKo, $natures[$nat][0], ($sp -join ','), $moveKo, ($tags -join ','), $style, ([int]$isMega), ($key -join ';'), $mvMeta, $pcts, $fst, "$nu,$nd")
  }
  return ,$sets
}
$mateIds = { param($v) return (@($v.teammate | ForEach-Object { if ($byShowdownName.ContainsKey($_)) { $byShowdownName[$_].showdownId } elseif ($byName.ContainsKey($_)) { $byName[$_].showdownId } } | Where-Object { $_ }) -join ',') }

foreach ($k in $koRoster) {
  $key0 = $k[0]; $koName = $k[2]; $dex = $key0.Substring(0, 4)
  $sid = $null
  if ($manual.ContainsKey($key0)) { $sid = $manual[$key0] } elseif ($byName.ContainsKey($enByKey[$key0])) { $sid = $byName[$enByKey[$key0]].showdownId }
  if (-not $sid -or -not $byId.ContainsKey($sid)) { $report.Add("NOMATCH $key0 $koName"); continue }
  $p = $byId[$sid]
  if ($key0 -eq '0931-000') { $koName = '시비꼬 (그린 페더)' } elseif ($key0 -eq '0931-002') { $koName = '시비꼬 (옐로 페더)' }
  $prim = $p.summary.primary
  $types = ($p.summary.types -join '/')
  $stats = "$($prim.hp),$($prim.attack),$($prim.defense),$($prim.sp_attack),$($prim.sp_defense),$($prim.speed)"
  $sum = Get-Summary $p
  if (-not $sum) { $report.Add("NODATA $sid"); $line = "$sid|$dex|$koName|$types|0|-|$stats||" }
  else {
    $rows = Get-Rows $sid; if ($rows.Count -eq 0) { $report.Add("NOROWS $sid") }
    $pos = 0; if ($sum.src -eq 'S') { $pos = [int]$sum.s.position }
    $sets = & $buildSets $sum $rows 'S'
    $line = "$sid|$dex|$koName|$types|$pos|$($sum.src)|$stats|$(& $mateIds $sum.s.values)|" + ($sets -join '#')
  }
  # 더블: 현재 더블 → 이전 시즌 더블 → (없으면) 싱글 데이터 재사용
  $sumD = Get-SummaryD $p
  if ($sumD) {
    $rowsD = Get-Rows $sid 'rowsD'; if ($rowsD.Count -eq 0) { $report.Add("NOROWSD $sid") }
    $dpos = 0; if ($sumD.src -eq 'D') { $dpos = [int]$sumD.s.position }
    $setsD = & $buildSets $sumD $rowsD 'D'
    $line += "|$dpos|$($sumD.src)|$(& $mateIds $sumD.s.values)|" + ($setsD -join '#')
  } elseif ($sum) {
    $line += "|0|S|$(& $mateIds $sum.s.values)|" + ($sets -join '#')
  } else { $line += "|0|-||" }
  $out.Add($line)
}

$out | Set-Content "$Dir\roster-data.txt" -Encoding UTF8
$usedIt.GetEnumerator() | Sort-Object Name | ForEach-Object { "$($_.Name)|$($_.Value)" } | Set-Content "$Dir\used-items.txt" -Encoding UTF8; $usedAb.Keys | Sort-Object | Set-Content "$Dir\used-abilities.txt" -Encoding UTF8; $usedMv.GetEnumerator() | Sort-Object Name | ForEach-Object { "$($_.Name)|$($_.Value)" } | Set-Content "$Dir\used-moves.txt" -Encoding UTF8
"lines=$($out.Count)"
"report:"; $report
"missing translations (unique):"; $missing | Sort-Object -Unique