// Every word on the page, in both languages. Same names in both; anything with a slot is a function that returns a whole sentence.
// Numbers of batters and fields, places and dates come in as plain values, so each language can order and count them its own way.
import { facts } from './codes.js';

const commas = n => n.toLocaleString('en-US');
const clock = lang => at => new Date(at).toLocaleTimeString(lang, { hour: 'numeric', minute: '2-digit' });
const dayAndClock = lang => at => new Date(at).toLocaleString(lang, { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });

// ---- English ----

const MONTHS = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const NUMBERS = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const count = n => NUMBERS[n] ?? commas(n);
const FIELDER = ['', 'pitcher', 'catcher', 'first baseman', 'second baseman', 'third baseman', 'shortstop', 'left fielder', 'center fielder', 'right fielder'];
const FIELD = { 7: 'left field', 8: 'center field', 9: 'right field' };
const CAUSE = { single: 'single', double: 'double', triple: 'triple', homer: 'home run', walk: 'walk', hitBatter: 'hit by the pitch', interference: 'interference', error: 'error', gotAway: 'safe after strike three' };

const en = {
  name: 'Lights Out',
  about: year => `Each field is one team in one real game of ${year}.`,
  tonight: 'Tonight', explain: 'What is this?',
  // the opening
  batter: 'batter', base: 'base', demoOut: 'Out. Still lit.', demoOn: 'On base. Lights out.',
  rule: 'In a full game a team puts out 27 batters. If nobody reaches base, that is a perfect game.',
  scene: (year, n) => `Each field is one team in a real ${year} game. All ${commas(n)} start together. When a batter reaches base, the lights go out.`,
  question: 'How many will still be lit at the end?', choice: n => commas(n), justWatch: 'Just watch', goOn: 'Keep watching',
  // the board
  wall: 'The wall. Arrow keys move between fields, Enter opens one, Space pauses.', wallKind: 'wall of ball fields', progress: 'Progress',
  stillLit: 'still lit', batterOf: n => `Batter ${n} of 27`, tally: (n, of) => `${n ? count(n) : 'No'} perfect game${n > 1 ? 's' : ''} in ${commas(of)} tries`,
  pause: 'Pause', play: 'Play', again: 'Watch again', watch: year => `Watch ${year}`, reachedLast: n => `${count(n)} got to the last batter`,
  real: 'The results are real. The movement is our drawing.', links: 'Pages', home: 'Rain Delay', street: 'Hats Off', numbers: 'By the Numbers',
  broken: 'The games did not load. Please reload the page.',
  // places and days
  city: s => s, day: s => `${s.date % 100} ${MONTHS[Math.floor(s.date / 100)]}`,
  where: s => `${s.city}, ${en.day(s)}`, whereYear: (s, year) => `${en.where(s)} ${year}`,
  side: s => (s.home ? 'Home side pitching' : 'Visitors pitching'),
  who: s => `${s.pitching} (${s.home ? 'the home side' : 'the visitors'}) pitching to ${s.batting === s.pitching ? `the other ${s.batting} team` : s.batting}${s.game === 2 ? ', second game of the day' : ''}`,
  // hints
  isLit: 'Still lit.', isPerfect: 'Never went out.', isShort: 'The game stopped early.', fellAt: s => `${en.where(s)}. Lights out at batter ${s.out}.`,
  // the card
  cardOuts: n => (n === 0 ? 'The first batter is up. Still lit.' : n === 1 ? 'One batter out. Still lit.' : `${n} batters out in a row. Still lit.`),
  cardPerfect: 'A perfect game: 27 batters, 27 outs. The lights stayed on.', cardLast: code => `The last one: ${en.words(code)}`,
  cardShort: n => `The game stopped after batter ${n}. That is not a perfect game.`,
  cardFell: n => (n === 1 ? 'The very first batter put the lights out.' : n === 2 ? 'One batter out. Then batter 2 put the lights out.' : `${n - 1} batters out in a row. Then batter ${n} put the lights out.`),
  shorthand: 'Scorer\'s shorthand:', seeIt: 'See it played by numbers', earlier: 'Earlier', later: 'Later', playAgain: 'Play again', close: 'Close',
  // the line under the wall
  firstUp: 'The first batter is up.', andOut: words => `${words} Lights out.`, andLit: words => `${words} Still lit.`, andAll: words => `${words} That is all 27.`,
  toGo: n => (n === 1 ? 'Last batter' : `${n} to go`), before: (s, n) => `${en.where(s)}. ${n === 1 ? 'The last batter.' : `${n} to go.`}`,
  onBase: 'The batter is on base.', oneShort: 'One batter short. Lights out.', allLit: '27 of 27',
  verdict: n => `${count(n)} made it. 27 batters, nobody on base: a perfect game.`,
  guessed: (guess, n) => (guess === n ? `You guessed ${commas(guess)}, and you were right!` : `You guessed ${commas(guess)}. It was ${n}.`),
  open: 'Open any field to see what put it out.',
  sameMoment: n => `The same moment in all ${commas(n)} fields.`, yellow: 'The yellow dot is the batter who got on base.', closer: 'Dark fields leave. The rest move closer.',
  whole: 'Put out all 27 in a row, and the lights stay on to the end.',
  fell: s => `${en.where(s)}: ${en.cause(s.codes.at(-1))}.`, left: (n, batters) => `${count(n)} left. ${count(batters)} batters to go.`,
  notes: { detroit2010: { text: 'Replays showed the runner was out. The umpire said so after the game.', call: 'The umpire says the batter reached base.',
    short: 'Replays showed the runner was out. The umpire later agreed.', source: 'Society for American Baseball Research' } },
  /** Two or three words for what put a light out. */
  cause: code => CAUSE[facts(code).name],
  /** One plain sentence about a play. */
  words(code) {
    const f = facts(code), who = FIELDER[f.who], place = f.to ? ` to ${FIELD[f.to]}` : who ? ` fielded by the ${who}` : '';
    const base = ['', 'first base', 'second base', 'third base', 'home'][f.base], got = `The batter got to ${base}.`;
    const went = f.base === 1 ? 'so the batter went to first base.' : `and the batter got to ${base}.`;
    switch (f.name) {
      case 'walk': return f.onPurpose ? 'Walked on purpose.' : `Walk. Four pitches missed, ${went}`;
      case 'hitBatter': return `Hit by the pitch, ${went}`;
      case 'interference': return `The catcher got in the way of the swing, ${went}`;
      case 'error': return who ? `Error by the ${who}. The batter reached base.` : 'Error. The batter reached base.';
      case 'gotAway': return `Struck out, but the ball got away and the batter reached ${base}.`;
      case 'strikeout': return 'Strikeout.';
      case 'homer': return `A home run${place}.`;
      case 'single': case 'double': case 'triple': return f.overFence ? `A double that bounced over the fence. ${got}` : `A ${CAUSE[f.name]}${place}. ${got}`;
      case 'ground': return f.thrown ? `Out, ${f.thrown.map(n => FIELDER[n]).join(' to ')}.` : `${f.bunt ? 'Bunt' : 'Ground ball'} to the ${who}. Out at first.`;
      default: { const ball = { F: 'Fly ball', L: 'Line drive', P: 'Pop-up' }[f.travel]; return ball ? `${ball} caught by the ${who}.` : `Put out by the ${who}.`; }
    }
  },
  // tonight
  tonightAbout: { mlb: 'Major League games, live. Each field is one team.', winter: 'Winter league games, live. Each field is one team.' },
  tonightScene: 'Each field is one team in a game tonight. When a batter reaches base, the lights go out.',
  tonightWall: 'Tonight\'s games. Arrow keys move between fields.', back: year => `Back to ${year}`, longest: n => `Longest run: ${n}${n > 27 ? '' : ' of 27'}`,
  asking: 'Asking MLB for tonight\'s games.', failed: 'MLB\'s live scores are not answering. We will keep trying.',
  // `at` is null when a game is to come but its hour is not known, and undefined when there is none
  noGames: at => (at ? `No games right now. The next one starts ${dayAndClock('en')(at)}.` : at === null ? 'No games right now. The next one has no starting time yet.' : 'No games right now, and none are on the calendar yet.'),
  best: (team, n) => (n < 27 ? `${team}: ${en.cardOuts(n)}` : `${team}: ${n} in a row, and the game is not over.`), noneOut: 'The first batters are up.',
  allDark: at => (at ? `Every light is out. The next game starts at ${clock('en')(at)}.` : at === null ? 'Every light is out. The next game has not started yet.' : 'Every light is out. No perfect game tonight.'),
  notYet: at => (at ? `The first game starts at ${clock('en')(at)}.` : 'The first game has not started yet.'), didIt: team => `${team}: 27 batters, 27 outs. A perfect game!`,
  inARow: n => (n === 1 ? '1 out' : `${n} in a row`), run: (n, team) => `${en.inARow(n)}: ${team}`,
  state: { waiting: s => (s.tbd ? 'Not started yet' : clock('en')(s.at)), lit: s => (s.out ? en.inARow(s.out) : 'First batter up'), dark: s => `Batter ${s.out + 1}: ${en.event(s.by)}`, perfect: () => 'Perfect game', short: s => `Ended after ${s.out}` },
  tell: s => `${s.team}, pitching to ${s.against}${s.city ? ` in ${s.city}` : ''}. ` + {
    waiting: s.tbd ? 'It has not started yet.' : `Starts at ${clock('en')(s.at)}.`, lit: en.cardOuts(s.out), dark: `Lights out at batter ${s.out + 1}: ${en.event(s.by)}.`, perfect: en.cardPerfect,
    short: `The game ended after ${s.out} outs in a row. That is not a perfect game.` }[s.state],
  event: by => ({ single: 'single', double: 'double', triple: 'triple', home_run: 'home run', walk: 'walk', intent_walk: 'walked on purpose', hit_by_pitch: 'hit by the pitch',
    field_error: 'error', catcher_interf: 'interference', strikeout: 'safe after strike three' }[by] ?? 'reached base'),
  scores: 'Live scores: MLB. Not affiliated with MLB.', copyright: 'Copyright notice',
};

// ---- Korean ----

const CITY = {
  Anaheim: '애너하임', Arizona: '애리조나', Arlington: '알링턴', Atlanta: '애틀랜타', Baltimore: '볼티모어', Boston: '보스턴', California: '캘리포니아', Chicago: '시카고',
  Cincinnati: '신시내티', Cleveland: '클리블랜드', Colorado: '콜로라도', Denver: '덴버', Detroit: '디트로이트', Florida: '플로리다', Houston: '휴스턴', 'Kansas City': '캔자스시티',
  'Los Angeles': '로스앤젤레스', Miami: '마이애미', Milwaukee: '밀워키', Minneapolis: '미니애폴리스', Minnesota: '미네소타', Montreal: '몬트리올', 'New York': '뉴욕', Oakland: '오클랜드',
  Philadelphia: '필라델피아', Phoenix: '피닉스', Pittsburgh: '피츠버그', 'San Diego': '샌디에이고', 'San Francisco': '샌프란시스코', 'San Juan': '산후안', Seattle: '시애틀',
  'St. Louis': '세인트루이스', 'St. Petersburg': '세인트피터즈버그', 'Tampa Bay': '탬파베이', Texas: '텍사스', Tokyo: '도쿄', Toronto: '토론토', Washington: '워싱턴',
};
const SUBI = ['', '투수', '포수', '1루수', '2루수', '3루수', '유격수', '좌익수', '중견수', '우익수'];
const SIDE = { 7: '왼쪽', 8: '가운데', 9: '오른쪽' };
const WHY = { single: '안타', double: '2루타', triple: '3루타', homer: '홈런', walk: '볼넷', hitBatter: '몸에 맞는 공', interference: '포수의 방해', error: '실책', gotAway: '삼진 뒤 출루' };
/** The particle that fits the last letter: josa('뉴욕', '이', '가') is '이'. */
export const josa = (word, closed, open) => ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? closed : open);

const ko = {
  name: '마지막 불빛',
  about: year => `야구장 하나는 ${year}년 실제 경기에 나선 한 팀이에요.`,
  tonight: '오늘 밤', explain: '이게 뭐예요?',
  batter: '타자', base: '1루', demoOut: '아웃. 아직 켜져 있어요.', demoOn: '출루. 불이 꺼져요.',
  rule: '한 팀이 한 경기를 꽉 채우면 아웃 27개를 잡아요. 그동안 아무도 출루하지 못하면 퍼펙트게임이에요.',
  scene: (year, n) => `야구장 하나는 ${year}년 실제 경기에 나선 한 팀이에요. ${commas(n)}개가 동시에 시작해요. 타자가 출루하면 불이 꺼져요.`,
  question: '끝까지 불이 켜져 있을 야구장은 몇 개일까요?', choice: n => `${commas(n)}개`, justWatch: '그냥 볼래요', goOn: '이어서 보기',
  wall: '벽. 화살표 키로 야구장을 옮겨 다니고, 엔터 키로 열고, 스페이스 키로 멈춰요.', wallKind: '야구장으로 된 벽', progress: '진행 상황',
  stillLit: '아직 켜짐', batterOf: n => `27명 중 ${n}번째 타자`, tally: (n, of) => `${commas(of)}번 중 퍼펙트게임 ${n}번`,
  pause: '멈춤', play: '재생', again: '다시 보기', watch: year => `${year}년 보기`, reachedLast: n => `${n}곳이 마지막 타자까지 갔어요`,
  real: '결과는 실제 기록이에요. 움직임은 저희가 그린 거예요.', links: '페이지', home: '야구 없는 날', street: '모자를 던져라', numbers: '숫자들의 수비',
  broken: '경기 기록을 불러오지 못했어요. 페이지를 새로 고쳐 주세요.',
  city: name => { if (!CITY[name]) throw new Error(`no Korean name for ${name}`); return CITY[name]; },
  day: s => `${Math.floor(s.date / 100)}월 ${s.date % 100}일`, where: s => `${ko.city(s.city)}, ${ko.day(s)}`, whereYear: (s, year) => `${ko.city(s.city)}, ${year}년 ${ko.day(s)}`,
  side: s => (s.home ? '홈팀이 던져요' : '원정팀이 던져요'),
  who: s => { const a = ko.city(s.pitching), b = s.batting === s.pitching ? `${a}의 다른 팀` : ko.city(s.batting); return `${a}(${s.home ? '홈팀' : '원정팀'})${josa(a, '이', '가')} ${b}${josa(b, '을', '를')} 상대로 던졌어요${s.game === 2 ? ' (그날의 두 번째 경기)' : ''}`; },
  isLit: '아직 켜져 있어요.', isPerfect: '끝까지 켜져 있었어요.', isShort: '경기가 일찍 끝났어요.', fellAt: s => `${ko.where(s)}. ${s.out}번째 타자에서 불이 꺼졌어요.`,
  cardOuts: n => (n === 0 ? '첫 타자가 나왔어요. 아직 켜져 있어요.' : n === 1 ? '타자 1명 아웃. 아직 켜져 있어요.' : `타자 ${n}명을 연달아 아웃시켰어요. 아직 켜져 있어요.`),
  cardPerfect: '퍼펙트게임. 타자 27명을 모두 아웃시켰고, 불은 끝까지 켜져 있었어요.', cardLast: code => `마지막 타자: ${ko.words(code)}`,
  cardShort: n => `타자 ${n}명 만에 경기가 끝났어요. 퍼펙트게임은 아니에요.`,
  cardFell: n => (n === 1 ? '첫 타자가 바로 불을 껐어요.' : n === 2 ? '타자 1명 아웃. 그다음 2번째 타자가 불을 껐어요.' : `타자 ${n - 1}명이 연달아 아웃. 그다음 ${n}번째 타자가 불을 껐어요.`),
  shorthand: '기록 부호:', seeIt: '숫자들의 플레이로 보기', earlier: '이전', later: '다음', playAgain: '다시 보기', close: '닫기',
  firstUp: '첫 타자가 나왔어요.', andOut: words => `${words} 불이 꺼졌어요.`, andLit: words => `${words} 아직 켜져 있어요.`, andAll: words => `${words} 27명 모두 아웃이에요.`,
  toGo: n => (n === 1 ? '마지막 타자' : `${n}명 남음`), before: (s, n) => `${ko.where(s)}. ${n === 1 ? '마지막 타자예요.' : `${n}명 남았어요.`}`,
  onBase: '타자가 출루했어요.', oneShort: '딱 한 명이 모자랐어요. 불이 꺼졌어요.', allLit: '27명 모두 아웃',
  verdict: n => `${n}곳이 끝까지 켜져 있어요. 타자 27명, 출루 0명. 퍼펙트게임이에요.`,
  guessed: (guess, n) => (guess === n ? `${commas(guess)}개라고 하셨죠. 맞았어요!` : `${commas(guess)}개라고 하셨죠. 실제로는 ${n}개였어요.`),
  open: '아무 야구장이나 눌러 왜 꺼졌는지 보세요.',
  sameMoment: n => `야구장 ${commas(n)}개의 같은 순간이에요.`, yellow: '노란 점이 출루한 타자예요.', closer: '꺼진 야구장은 떠나고, 남은 야구장이 모여요.',
  whole: '27명을 연달아 아웃시키면 불이 끝까지 켜져 있어요.',
  fell: s => `${ko.where(s)}: ${ko.cause(s.codes.at(-1))}.`, left: (n, batters) => `야구장 ${commas(n)}개, 타자 ${batters}명 남았어요.`,
  notes: { detroit2010: { text: '느린 화면으로 보니 주자는 아웃이었어요. 심판도 경기 뒤에 그렇게 말했어요.', call: '심판은 타자가 출루했다고 해요.',
    short: '느린 화면으로는 아웃이었어요. 심판도 나중에 인정했어요.', source: '미국야구연구협회 글(영어)' } },
  cause: code => WHY[facts(code).name],
  words(code) {
    const f = facts(code), who = SUBI[f.who], place = f.to ? `${SIDE[f.to]} 외야로 간 ` : who ? `${who} 쪽 ` : '';
    const base = ['', '1루', '2루', '3루', '홈'][f.base], got = `타자가 ${base}까지 갔어요.`, went = f.base === 1 ? '1루로 나갔어요.' : `${base}까지 갔어요.`;
    switch (f.name) {
      case 'walk': return f.onPurpose ? '일부러 내준 볼넷.' : `볼넷. 볼 네 개를 얻어 ${went}`;
      case 'hitBatter': return `몸에 맞는 공. 타자가 ${went}`;
      case 'interference': return `포수가 스윙을 방해해서 타자가 ${went}`;
      case 'error': return `${who ? `${who} ` : ''}실책. 타자가 출루했어요.`;
      case 'gotAway': return `삼진. 하지만 공이 빠져서 타자가 ${went}`;
      case 'strikeout': return '삼진.';
      case 'homer': return f.to ? `${SIDE[f.to]}${josa(SIDE[f.to], '으로', '로')} 친 홈런.` : '홈런.';
      case 'single': case 'double': case 'triple': return f.overFence ? `튀어서 담장을 넘어간 2루타. ${got}` : `${place}${WHY[f.name]}. ${got}`;
      case 'ground': return f.thrown ? `${f.thrown.map(n => SUBI[n]).join(', ')}를 거쳐 아웃.` : `${who} 쪽 ${f.bunt ? '번트' : '땅볼'}. 1루에서 아웃.`;
      default: { const ball = { F: '뜬공을', L: '직선타를', P: '높이 뜬 공을' }[f.travel] ?? '공을'; return `${who}가 ${ball} 잡아 아웃.`; }
    }
  },
  tonightAbout: { mlb: '지금 메이저리그 경기예요. 야구장 하나가 한 팀이에요.', winter: '지금 겨울 리그 경기예요. 야구장 하나가 한 팀이에요.' },
  tonightScene: '야구장 하나는 오늘 밤 경기에 나선 한 팀이에요. 타자가 출루하면 불이 꺼져요.',
  tonightWall: '오늘 밤 경기. 화살표 키로 야구장을 옮겨 다녀요.', back: year => `${year}년 보기`, longest: n => (n > 27 ? `최고: ${n}명 연속` : `최고: 27명 중 ${n}명`),
  asking: 'MLB에 오늘 밤 경기를 물어보고 있어요.', failed: 'MLB 실시간 점수가 응답하지 않아요. 계속 다시 물어볼게요.',
  noGames: at => (at ? `지금은 경기가 없어요. 다음 경기는 ${dayAndClock('ko')(at)}에 시작해요.` : at === null ? '지금은 경기가 없어요. 다음 경기는 시작 시간이 아직 정해지지 않았어요.' : '지금은 경기가 없고, 다음 일정도 아직 없어요.'),
  best: (team, n) => `${team}: ${ko.inARow(n)}. ${n < 27 ? '아직 켜져 있어요.' : '경기는 아직 안 끝났어요.'}`, noneOut: '첫 타자들이 나왔어요.',
  allDark: at => (at ? `불이 모두 꺼졌어요. 다음 경기는 ${clock('ko')(at)}에 시작해요.` : at === null ? '불이 모두 꺼졌어요. 다음 경기는 아직 시작하지 않았어요.' : '불이 모두 꺼졌어요. 오늘 밤 퍼펙트게임은 없어요.'),
  notYet: at => (at ? `첫 경기는 ${clock('ko')(at)}에 시작해요.` : '첫 경기는 아직 시작하지 않았어요.'), didIt: team => `${team}: 타자 27명, 아웃 27개. 퍼펙트게임!`,
  inARow: n => (n === 1 ? '1명 아웃' : `${n}명 연속 아웃`), run: (n, team) => `${ko.inARow(n)}: ${team}`,
  state: { waiting: s => (s.tbd ? '아직 시작 전' : clock('ko')(s.at)), lit: s => (s.out ? ko.inARow(s.out) : '첫 타자'), dark: s => `${s.out + 1}번째 타자: ${ko.event(s.by)}`, perfect: () => '퍼펙트게임', short: s => `${s.out}명에서 경기 끝` },
  tell: s => `${s.team}. 상대: ${s.against}${s.city ? `. 장소: ${s.city}` : ''}. ` + {
    waiting: s.tbd ? '아직 시작하지 않았어요.' : `${clock('ko')(s.at)}에 시작해요.`, lit: ko.cardOuts(s.out), dark: `${s.out + 1}번째 타자에서 불이 꺼졌어요: ${ko.event(s.by)}.`, perfect: ko.cardPerfect, short: ko.cardShort(s.out) }[s.state],
  event: by => ({ single: '안타', double: '2루타', triple: '3루타', home_run: '홈런', walk: '볼넷', intent_walk: '일부러 내준 볼넷', hit_by_pitch: '몸에 맞는 공',
    field_error: '실책', catcher_interf: '포수의 방해', strikeout: '삼진 뒤 출루' }[by] ?? '출루'),
  scores: '실시간 점수: MLB. 이 페이지는 MLB와 관계가 없어요.', copyright: '저작권 안내(영어)',
};

export const strings = { en, ko };
