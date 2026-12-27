// Every word the page, the pictures and <ball-play> can show, in both languages. Whole sentences with places to fill in; nothing is glued together elsewhere.
// Fielders are 1 to 9 (0: the scorer did not know), bases 1 2 3 'H', runners 'B' (the batter) 1 2 3.

const NUMBER = n => n.toLocaleString('en-US');                               // 13,214 in both languages

// ------------------------------------------------------------------ English

const WHO = ['Someone', 'Pitcher', 'Catcher', 'First baseman', 'Second baseman', 'Third baseman', 'Shortstop', 'Left fielder', 'Center fielder', 'Right fielder'];
const TO = ['someone', 'the pitcher', 'the catcher', 'first', 'second', 'third', 'short', 'left', 'center', 'right'];
const BASE = { 1: 'first', 2: 'second', 3: 'third', H: 'home' };
const COUNT = ['No', 'One', 'Two', 'Three', 'Four'];
const capital = s => s[0].toUpperCase() + s.slice(1);
const runner = r => r === 'B' ? 'the batter' : `the runner from ${BASE[r]}`;
// A chase between two bases is long; then the names are only listed.
const relay = by => by.length > 5 ? `${by.length - 1} throws: ${by.map(f => TO[f].replace('the ', '')).join(', ')}` : by.map((f, i) => i ? TO[f] : WHO[f]).join(' to ');
/** The same as sentences after another one: nobody named, one name, a chain. */
const relayed = by => !by.length ? '' : by.length === 1 ? ` ${WHO[by[0]]} gets the out.` : ` ${relay(by)}.`;
const taken = bases => bases.length === 3 ? 'the bases loaded' : bases.length === 2 ? `runners on ${BASE[bases[0]]} and ${BASE[bases[1]]}` : `a runner on ${BASE[bases[0]]}`;
const times = n => n ? `${NUMBER(n)} time${n > 1 ? 's' : ''}` : 'never';
const where = (city, iso) => `${city}, ${new Date(iso + 'T12:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}`;

const en = {
  name: 'By the Numbers', home: 'Rain Delay', lights: 'Lights Out', hats: 'Hats Off', pages: 'Pages', back: 'Back to Lights Out',
  lead: 'Every fielder in baseball has a number.',
  about: '6-4-3 is how a scorer writes “shortstop to second to first”. Here the numbers play it. Then you make the next play.',
  note: 'The results are real. The movement is our drawing.',
  names: 'Show position names', noNames: 'Hide position names',
  fielders: 'Fielders. Press one to send the ball there.', play: 'The play',
  type: 'Play, in scorer’s shorthand', example: 'or type it: 5-4-3 DP',
  link: 'Copy link', save: 'Save animation', tag: 'Copy HTML tag',
  real: 'These really happened',
  counted: years => `Plays counted in every regular-season game of ${years.slice(0, -1).join(', ')} and ${years.at(-1)}.`,

  position: ['', 'pitcher', 'catcher', 'first base', 'second base', 'third base', 'shortstop', 'left field', 'center field', 'right field'],
  key: n => `${n}, ${WHO[n].toLowerCase()}`,
  turn: { touch: 'Your turn. Tap any number: the ball goes there.', mouse: 'Your turn. Click any number, or press its key: the ball goes there.' },
  tryIt: { touch: 'Tap any number to play one yourself.', mouse: 'Click any number, or press its key, to play one yourself.' },
  again: 'Press a number to play your own again.',
  noCounts: 'The counts did not load. Reload the page to see how often a play happened.', noList: 'The list did not load. Reload the page to see it.',
  inks: 'The dark numbers are the fielders. A red R is a runner.',
  throwNow: 'Now the throw. Press who gets it, before the runner does.', caughtNow: 'Caught. Now catch the runner: who gets the throw?',
  result: { never: 'Not one game we counted has that play! Another?', two: 'You got two! Now try to make a play nobody made.', one: 'You got one. There were two runners. Again?', none: 'Everybody is safe. Throw sooner. Again?' },
  rarest: (code, n) => `Your rarest: ${code}, ${times(n)}.`,
  saved: file => `Saved ${file}.`, savedAndCopied: file => `Saved ${file}. The line for a README is copied too.`,
  linkCopied: 'Link copied.', tagCopied: 'Copied. Paste it into any web page.', refused: 'The browser did not allow copying.',

  where, realPlay: (title, city, iso) => `${title}. ${where(city, iso)}.`,
  titles: {
    'POCS2(13634136)': 'Seven throws to get one runner',
    '4/LTP.2X2(4);1X1(4)': 'One player, three outs',
    'HR8/L8LXD/IPHR.3-H;2-H;1-H': 'Four runs, and the ball stays in the park',
    'E1/G.1-H(E1/TH);B-H(E1/TH)(UR)': 'Three errors, one pitcher',
    '25(2)6(1)3/GTP/G2L-': 'A triple play that starts at the catcher',
  },
  odds: {
    never: games => `Not once in ${NUMBER(games)} real games.`,
    neverAgain: games => `Not once in six later seasons, ${NUMBER(games)} games.`,
    once: (games, city, iso) => `Once in ${NUMBER(games)} real games: ${where(city, iso)}.`,
    rare: (games, n, city, iso) => `Only ${n} times in ${NUMBER(games)} real games. The last: ${where(city, iso)}.`,
    often: (games, n, outs) => `${NUMBER(n)} ${{ 2: 'double plays like this', 3: 'triple plays like this' }[outs] ?? 'times'} in ${NUMBER(games)} real games.`,
    needs: bases => `It takes ${taken(bases)}.`,
    asDouble: (code, n, bases) => `With ${taken(bases)}: ${code}${n === null ? '' : `, ${times(n)}`}`,
  },

  unread: { empty: 'Type a play: 6-4-3 DP, F8, K or HR.', part: (part, rest) => `I can't read “${part}”. The rest says: ${rest}`, all: (part, why) => `I can't read “${part}”: ${why}. Try 6-4-3 DP, F8, K or HR.` },
  why: why => why,

  // One sentence for each thing words.js can find in a play.
  say: {
    homer: inside => inside ? 'Home run, and the ball never left the park.' : 'Home run.',
    hit: (kind, f, how) => `${capital(how === 'bunt' || how === 'infield' ? `${how} ${kind}` : kind)}${how === 'over' ? ' that bounces over the fence' : f >= 7 ? ` to ${TO[f]}` : f ? ` to the ${WHO[f].toLowerCase()}` : ''}.`,
    strikeout: looking => looking ? 'Strike three, and the batter only watched.' : 'Strike three.',
    dropped: by => `${relay(by)}, who drops it.`, thrownAway: f => `${WHO[f]} throws it away.`, error: f => `Error by the ${WHO[f].toLowerCase()}.`,
    'foul error': f => `${WHO[f]} drops a foul ball. The batter stays up.`,
    nobody: f => `${WHO[f]} has it, and gets nobody.`,
    interference: f => `${WHO[f]} gets in the way. The batter takes first.`,
    obstruction: (f, batter) => `${WHO[f]} is in the ${batter ? 'batter' : 'runner'}'s way.`,
    steal: bases => ['', 'Stolen base.', 'Double steal.', 'Triple steal.'][bases.length],
    'caught stealing': by => `Caught stealing.${relayed(by)}`, wildThrow: () => 'The runner goes, and the ball gets away.',
    pickoff: by => `Picked off.${relayed(by)}`, pickoffAway: () => 'A pickoff throw, and the ball gets away.', pickoffThrow: base => `A throw to ${BASE[base]}.`,
    walk: () => 'Ball four. The batter walks.', 'intentional walk': () => 'Walked on purpose.', 'hit by pitch': () => 'The pitch hits the batter.', balk: () => 'Balk: an illegal move by the pitcher.', 'no play': () => 'No play: a new player comes in.',
    'wild pitch': () => 'Wild pitch. It gets past the catcher.', 'passed ball': () => 'The catcher lets it through.', indifference: () => 'Nobody tries to stop the runner.', 'other advance': () => 'The runner takes a chance.',
    caught: (f, foul) => `${WHO[f]} catches it${foul ? ' in foul ground' : ''}.`,
    sacrifice: how => `Sacrifice ${how}.`, relay: by => relayed(by).trim(), stepsOnFirst: () => 'First baseman picks it up and steps on first.', alone: f => `${WHO[f]} does it alone.`, getsOut: f => `${WHO[f]} gets the out.`,
    allThree: () => 'Three outs, one player.',
    passed: r => `${capital(runner(r))} is out for passing a teammate.`,
    doubledOff: by => `${relay(by)}, before the runner gets back.`, doubledOffAlone: (f, base) => `${WHO[f]} is on ${BASE[base]} before the runner gets back.`,
    out: (r, at, by) => `${by.length ? `${relay(by)}: ${runner(r)}` : capital(runner(r))} is out${at === 'H' ? ' at home' : at ? ` at ${BASE[at]}` : ''}.`,
    reaches: base => `The batter reaches ${BASE[base]}.`, reachesAnyway: base => `But the ball gets away, and the batter reaches ${BASE[base]}.`,
    batterHome: () => 'The batter runs all the way home.', runs: (n, solo) => solo ? 'Nobody on base, so one run.' : `${COUNT[n]} run${n > 1 ? 's' : ''}.`,
    errors: (n, oneMan) => `${COUNT[n]} errors${oneMan ? ' by one player' : ''}.`,
    takes: (r, base) => `${capital(runner(r))} takes ${BASE[base]}.`, movesUp: (r, base) => `${capital(runner(r))} moves up to ${BASE[base]}.`,
    outs: n => `${COUNT[n]} out.`,
  },
};

// ------------------------------------------------------------------ Korean
// The name of every fielder, runner and base but 홈 ends in a vowel, so 가, 를, 로 are always right after them.

const KO_WHO = ['누군가', '투수', '포수', '1루수', '2루수', '3루수', '유격수', '좌익수', '중견수', '우익수'];
const KO_BASE = { 1: '1루', 2: '2루', 3: '3루', H: '홈' };
const KO_COUNT = ['', '한', '두', '세', '네'];
const KO_HIT = { single: '안타', double: '2루타', triple: '3루타' };
const KO_CITY = {
  Anaheim: '애너하임', Arlington: '알링턴', Atlanta: '애틀랜타', Baltimore: '볼티모어', Bloomington: '블루밍턴', Boston: '보스턴', Chicago: '시카고', Cincinnati: '신시내티',
  Cleveland: '클리블랜드', Denver: '덴버', Detroit: '디트로이트', Houston: '휴스턴', 'Kansas City': '캔자스시티', 'Los Angeles': '로스앤젤레스', Miami: '마이애미', Milwaukee: '밀워키',
  Minneapolis: '미니애폴리스', Montreal: '몬트리올', 'New York': '뉴욕', Oakland: '오클랜드', Philadelphia: '필라델피아', Phoenix: '피닉스', Pittsburgh: '피츠버그',
  'San Diego': '샌디에이고', 'San Francisco': '샌프란시스코', 'San Juan': '산후안', Seattle: '시애틀', 'St. Louis': '세인트루이스', 'St. Petersburg': '세인트피터즈버그', Toronto: '토론토', Washington: '워싱턴',
};
const koTo = base => base === 'H' ? '홈으로' : `${KO_BASE[base]}로`;
const koRunner = r => r === 'B' ? '타자' : `${KO_BASE[r]} 주자`;
/** Who threw to whom. A sentence that can go on; with 요 it ends. */
const koRelay = by => by.length === 1 ? `${KO_WHO[by[0]]}가 직접 처리해` : by.length < 4 ? `${by.slice(1).map((f, i) => `${KO_WHO[by[i]]}가 ${KO_WHO[f]}에게`).join(', ')} 던져`
  : `공이 ${by.map(f => KO_WHO[f]).join(', ')}로 이어져`;
const koRelayed = by => !by.length ? '' : by.length > 5 ? `공을 ${by.length - 1}번 던져요: ${by.map(f => KO_WHO[f]).join(', ')}.` : `${koRelay(by)}요.`;
const koTimes = n => n ? `${NUMBER(n)}번` : '한 번도 없었어요';
const koWhere = (city, iso) => { const [y, m, d] = iso.split('-').map(Number); return `${y}년 ${m}월 ${d}일, ${KO_CITY[city]}`; };
const koOn = bases => bases.map(b => KO_BASE[b]).join(', ');
// The reader explains itself in English. These start the same way.
const KO_WHY = {
  'does not say who had the ball': '누가 공을 잡았는지 나와 있지 않아요.',
  'does not say which base': '어느 베이스인지 나와 있지 않아요.',
  'a sacrifice fly names one fielder': '희생플라이에는 수비수를 한 명만 써요.',
  'does not say which runner was doubled off': '어느 주자가 함께 아웃됐는지 나와 있지 않아요.',
  'does not say where the two outs were made': '두 명이 어디에서 아웃됐는지 나와 있지 않아요.',
  'does not say where the three outs were made': '세 명이 어디에서 아웃됐는지 나와 있지 않아요.',
  'says twice what happened to': '같은 사람에게 일어난 일이 두 번 적혀 있어요.',
  'not a modifier in Retrosheet\'s list': 'Retrosheet 목록에 없는 덧붙임 부호예요.',
  'not an event in Retrosheet\'s list': 'Retrosheet 목록에 없는 부호예요.',
  'not a fielding play in Retrosheet\'s form': 'Retrosheet가 수비를 적는 방식과 달라요.',
  'not a fielding credit': '수비수를 적는 자리인데 수비수가 아니에요.',
  'not a runner\'s advance': '1-3이나 2XH 같은 주자의 움직임이 아니에요.',
  'not part of a play this reader knows': '플레이에 이어질 수 없는 부분이에요.',
  'the parentheses do not match': '괄호가 맞지 않아요.',
  'no such base for a': '그런 플레이가 나올 수 없는 베이스예요.',
  'C needs the fielder charged': 'C 뒤에는 방해한 수비수가 있어야 해요. 예: C/E2.',
  'there is no play here': '플레이가 적혀 있지 않아요.',
};

const ko = {
  name: '숫자들의 수비', home: '야구 없는 날', lights: '마지막 불빛', hats: '모자를 던져라', pages: '페이지', back: '마지막 불빛으로 돌아가기',
  lead: '야구에서는 수비수마다 번호가 있어요.',
  about: '6-4-3은 “유격수가 2루수에게, 2루수가 1루수에게”라는 기록이에요. 여기서는 숫자들이 직접 뛰어요. 다음 플레이는 직접 만들어 보세요.',
  note: '결과는 실제 기록이에요. 움직임은 저희가 그린 거예요.',
  names: '포지션 이름 보기', noNames: '포지션 이름 숨기기',
  fielders: '수비수. 한 명을 누르면 공이 그리로 가요.', play: '플레이',
  type: '플레이의 기록 부호', example: '직접 입력: 5-4-3 DP',
  link: '링크 복사', save: '애니메이션 저장', tag: 'HTML 태그 복사',
  real: '실제로 있었던 플레이',
  counted: years => `플레이 횟수는 ${years.join(', ')}년 정규 시즌의 모든 경기에서 셌어요.`,

  position: ['', ...KO_WHO.slice(1)],
  key: n => `${n}번, ${KO_WHO[n]}`,
  turn: { touch: '이제 직접 해 보세요. 숫자를 누르면 공이 그리로 가요.', mouse: '이제 직접 해 보세요. 숫자를 클릭하거나 키보드로 누르면 공이 그리로 가요.' },
  tryIt: { touch: '숫자를 누르면 직접 해 볼 수 있어요.', mouse: '숫자를 클릭하거나 키보드로 누르면 직접 해 볼 수 있어요.' },
  again: '숫자를 누르면 다시 직접 할 수 있어요.',
  noCounts: '플레이 횟수를 불러오지 못했어요. 페이지를 새로 고치면 볼 수 있어요.', noList: '목록을 불러오지 못했어요. 페이지를 새로 고치면 볼 수 있어요.',
  inks: '짙은 숫자는 수비수, 빨간 R은 주자예요.',
  throwNow: '이제 던질 차례예요. 주자보다 먼저, 공을 받을 선수를 누르세요.', caughtNow: '잡았어요. 주자도 잡을 수 있어요. 누구에게 던질까요?',
  result: { never: '저희가 센 경기에는 한 번도 없던 플레이예요! 하나 더 해 볼까요?', two: '한꺼번에 두 명을 잡았어요! 이번에는 아무도 안 해 본 플레이를 만들어 보세요.', one: '한 명 잡았어요. 주자는 둘이었어요. 다시 해 볼까요?', none: '모두 세이프예요. 조금 더 빨리 던져 보세요.' },
  rarest: (code, n) => `지금까지 가장 드문 플레이는 이거예요: ${code}, ${koTimes(n)}.`,
  saved: file => `저장했어요: ${file}`, savedAndCopied: file => `저장했어요: ${file}. README에 넣을 한 줄도 복사했어요.`,
  linkCopied: '링크를 복사했어요.', tagCopied: '복사했어요. 아무 웹 페이지에나 붙여 넣으세요.', refused: '브라우저가 복사를 허용하지 않았어요.',

  where: koWhere, realPlay: (title, city, iso) => `${title}. ${koWhere(city, iso)}.`,
  titles: {
    'POCS2(13634136)': '주자 한 명 잡는 데 송구 일곱 번',
    '4/LTP.2X2(4);1X1(4)': '혼자서 아웃 세 개',
    'HR8/L8LXD/IPHR.3-H;2-H;1-H': '담장을 넘지 않은 만루홈런',
    'E1/G.1-H(E1/TH);B-H(E1/TH)(UR)': '투수 한 명이 실책 세 개',
    '25(2)6(1)3/GTP/G2L-': '포수에서 시작된 삼중살',
  },
  odds: {
    never: games => `실제 ${NUMBER(games)}경기에서 한 번도 없었어요.`,
    neverAgain: games => `그 뒤 여섯 시즌, ${NUMBER(games)}경기에서는 한 번도 없었어요.`,
    once: (games, city, iso) => `실제 ${NUMBER(games)}경기에서 딱 한 번 있었어요. ${koWhere(city, iso)}.`,
    rare: (games, n, city, iso) => `실제 ${NUMBER(games)}경기에서 ${n}번뿐이에요. 마지막은 ${koWhere(city, iso)}.`,
    often: (games, n, outs) => `${{ 2: '이런 병살은 ', 3: '이런 삼중살은 ' }[outs] ?? ''}실제 ${NUMBER(games)}경기에서 ${NUMBER(n)}번 나왔어요.`,
    needs: bases => bases.length === 3 ? '만루여야 해요.' : `${koOn(bases)}에 주자가 있어야 해요.`,
    asDouble: (code, n, bases) => `${bases.length === 3 ? '만루였다면' : `${koOn(bases)}에 주자가 있었다면`}: ${code}${n === null ? '' : `, ${koTimes(n)}`}`,
  },

  unread: { empty: '플레이를 써 보세요: 6-4-3 DP, F8, K, HR.', part: (part, rest) => `“${part}” 부분은 읽을 수 없어요. 나머지는 이래요: ${rest}`, all: (part, why) => `“${part}” 부분은 읽을 수 없어요. ${why} 6-4-3 DP, F8, K, HR처럼 써 보세요.` },
  why: why => KO_WHY[Object.keys(KO_WHY).find(k => why.startsWith(k))],

  say: {
    homer: inside => inside ? '그라운드 홈런. 공이 담장을 넘지 않았는데 홈까지 들어와요.' : '홈런.',
    hit: (kind, f, how) => how === 'over' ? `공이 땅에 튀고 담장을 넘어가 ${KO_HIT[kind]}가 돼요.`
      : `${f ? `${KO_WHO[f]} 쪽 ` : ''}${{ bunt: '번트 ', infield: '내야 ' }[how] ?? ''}${KO_HIT[kind]}.`,
    strikeout: looking => looking ? '스트라이크 세 개, 삼진. 타자는 보기만 했어요.' : '스트라이크 세 개, 삼진.',
    dropped: by => `${koRelay(by)}요. 그런데 ${KO_WHO[by.at(-1)]}가 놓쳐요.`, thrownAway: f => `${KO_WHO[f]}가 엉뚱한 곳으로 던져요.`, error: f => `${KO_WHO[f]} 실책.`,
    'foul error': f => `${KO_WHO[f]}가 파울 타구를 놓쳐요. 타자는 계속 타석에 있어요.`,
    nobody: f => `${KO_WHO[f]}가 공을 잡았지만 아무도 아웃시키지 못해요.`,
    interference: f => `${KO_WHO[f]}가 타자를 방해했어요. 타자는 1루로 나가요.`,
    obstruction: (f, batter) => `${KO_WHO[f]}가 ${batter ? '타자' : '주자'}의 길을 막았어요.`,
    steal: bases => bases.length === 1 ? '도루.' : `주자 ${KO_COUNT[bases.length]} 명이 함께 도루해요.`,
    'caught stealing': by => `도루 실패. ${koRelayed(by)}`.trim(), wildThrow: () => '주자가 뛰는데 공이 빠져요.',
    pickoff: by => `견제 아웃. ${koRelayed(by)}`.trim(), pickoffAway: () => '견제구를 던졌는데 공이 빠져요.', pickoffThrow: base => `${koTo(base)} 견제구를 던져요.`,
    walk: () => '볼 네 개, 볼넷. 타자가 1루로 걸어 나가요.', 'intentional walk': () => '일부러 볼넷을 줘요.', 'hit by pitch': () => '몸에 맞는 공. 타자가 1루로 나가요.', balk: () => '보크. 투수의 반칙 동작이에요.', 'no play': () => '플레이 없음. 선수가 바뀌어요.',
    'wild pitch': () => '폭투. 공이 포수 뒤로 빠져요.', 'passed ball': () => '포일. 포수가 공을 놓쳐요.', indifference: () => '주자가 뛰는데 아무도 막지 않아요.', 'other advance': () => '주자가 틈을 타서 뛰어요.',
    caught: (f, foul) => `${KO_WHO[f]}가 ${foul ? '파울 지역에서 ' : ''}타구를 잡아요.`,
    sacrifice: how => how === 'fly' ? '희생플라이.' : '희생번트.', relay: koRelayed, stepsOnFirst: () => '1루수가 공을 잡아 직접 1루를 밟아요.', alone: f => `${KO_WHO[f]}가 혼자서 아웃을 만들어요.`, getsOut: f => `${KO_WHO[f]}가 아웃을 잡아요.`,
    allThree: () => '삼중살, 아웃 세 개를 한 선수가 다 잡았어요.',
    passed: r => `${koRunner(r)}가 앞 주자를 앞질러서 아웃돼요.`,
    doubledOff: by => `${koRelay(by)} 돌아가던 주자도 아웃돼요.`, doubledOffAlone: (f, base) => `주자가 돌아오기 전에 ${KO_WHO[f]}가 ${KO_BASE[base]}를 밟아요.`,
    out: (r, at, by) => `${by.length ? `${koRelay(by)} ` : ''}${koRunner(r)}가 ${at ? `${KO_BASE[at]}에서 ` : ''}아웃돼요.`,
    reaches: base => `타자는 ${KO_BASE[base]}까지 가요.`, reachesAnyway: base => `그런데 공이 빠져서 타자가 ${koTo(base)} 나가요.`,
    batterHome: () => '타자가 홈까지 다 돌아요.', runs: (n, solo) => solo ? '주자가 없어서 한 점이에요.' : `${KO_COUNT[n]} 점 들어와요.`,
    errors: (n, oneMan) => oneMan ? `한 선수가 실책을 ${KO_COUNT[n]} 개 했어요.` : `실책이 ${KO_COUNT[n]} 개예요.`,
    takes: (r, base) => `${koRunner(r)}가 ${koTo(base)} 가요.`, movesUp: (r, base) => `${koRunner(r)}가 ${koTo(base)} 가요.`,
    outs: (n, clean) => `${clean ? ['', '', '병살, ', '삼중살, '][n] : ''}${KO_COUNT[n]} 명 아웃.`,
  },
};

export const STRINGS = { en, ko };
