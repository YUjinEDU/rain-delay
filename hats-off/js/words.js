// Every word the page shows, in both languages, and the few facts they are chosen by. Made from the board alone: nothing here knows how a game ends.
const NTH = (n) => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th');
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ymd = (iso) => iso.split('-').map(Number);
const N = ['No', 'One', 'Two', 'Three', 'Four'], many = (n, word) => `${n} ${word}${n === 1 || n === 'One' ? '' : 's'}`;

// The Korean particle that fits the last letter: josa('보스턴', '이', '가') is 보스턴이.
export const josa = (word, closed, open) => word + ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? closed : open);
const KO_CITY = { Boston: '보스턴', 'New York': '뉴욕', Philadelphia: '필라델피아', Chicago: '시카고', Brooklyn: '브루클린', Cincinnati: '신시내티', Cleveland: '클리블랜드' };
const KO_WHERE = [, '투수', '포수', '1루수', '2루수', '3루수', '유격수', '좌익수', '중견수', '우익수'], ko = (city) => KO_CITY[city];

export const TEXT = {
  en: {
    face: ['LeagueGothic, Impact, sans-serif', 1], // the board's lettering and how large it is cut
    title: 'Hats Off',
    scene: (year) => `It is ${year}. No radio, no television. The game is at the ballpark. You are in the crowd that follows it on this board.`,
    replay: (year) => `A real game from ${year}, replayed.`,
    note: 'The results are real. The movement is our drawing.',
    failed: 'The game did not load. Please open the page again.',
    sound: (on) => `Sound: ${on ? 'on' : 'off'}`, soundName: 'Sound',
    stay: 'Leave it on', rain: (on) => `Rain: ${on ? 'on' : 'off'}`, full: 'Full screen', leave: 'Leave', tap: (full) => `Press anywhere for sound${full ? ' and full screen' : ''}.`,
    links: { home: 'Rain Delay', lights: 'Lights Out', numbers: 'By the Numbers' }, linksName: 'Pages',
    to1912: 'Or see the last inning of 1912', toNow: 'See what is on now',
    city: (c) => c,
    place: (c, iso) => `${c}, ${TEXT.en.date(iso)}`,
    date: (iso) => { const [y, m, d] = ymd(iso); return `${d} ${MONTH[m - 1]} ${y}`; },
    time: (at, zone) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: zone }),
    next: (at, c, iso) => `Next at ${TEXT.en.time(at)}, your time: ${c}, ${TEXT.en.date(iso)}.`,
    opening: ({ home, away }) => [`${away} plays ${home}.`, `This street is for ${home}. ${home} is red.`],
    toBat: (c) => `${c} comes to bat.`,
    runnerGoes: 'The runner goes...',
    throwTo: (base) => `A throw to ${['', 'first', 'second', 'third'][base]}...`,
    ballTo: (n) => `The ball goes to ${[, 'the pitcher', 'the catcher', 'first', 'second', 'third', 'short', 'left field', 'center field', 'right field'][n]}...`,
    count: (b, s) => { if (s > 2) return 'Strike three.'; if (b > 3) return 'Ball four.'; const x = b && many(N[b], 'ball'), y = s && many(N[s], 'strike'); return x && y ? `${x}, ${y.toLowerCase()}.` : `${x || y}.`; },
    stakes({ inning, half, home, bats, leader, lead, runs, left, late }) {
      const score = leader ? `${leader} leads by ${lead}` : runs ? `Level at ${runs}` : 'No runs yet', outs = ['', 'one out', 'two outs', 'three outs'][left];
      const now = !left ? 'The side is out.' : late ? (half ? `${home} has ${outs} left. The street wants a hit.` : `${home} is ${outs} from winning. The street wants an out.`)
        : `${bats} bats. The street wants ${half ? 'a hit' : 'an out'}.`;
      return `${NTH(inning)} inning. ${score}. ${now}`;
    },
    series({ first, leader, won, lost, last, done }) {
      if (first) return 'The first game of the World Series.';
      if (!won) return 'Nobody has won a game of this World Series yet.';
      if (done) return `${leader} has won the World Series, ${won} to ${lost}.`;
      if (!leader) return `${many(N[won], 'game')} each in the World Series.${last ? ' Today decides it.' : ''}`;
      return `${leader} leads the World Series, ${won} to ${lost}.${last ? ' One more win ends it.' : ''}`;
    },
    result({ home, away, winner, loser, high, low, extra }) {
      const long = extra ? `, ${extra} innings` : '';
      return winner ? `${winner} ${high}, ${loser} ${low}${long}.` : `${home} ${high}, ${away} ${low}. Nobody wins today${long}.`;
    },
    board: { balls: 'BALLS', strikes: 'STRIKES', outs: 'OUTS', runs: 'RUNS', runner: 'RUNNER' },
    tag: (word, n) => (n > 1 ? `${n} RUNS` : word),
  },
  ko: {
    face: ['DoHyeon, sans-serif', .84],
    title: '모자를 던져라',
    scene: (year) => `때는 ${year}년, 라디오도 텔레비전도 없어요. 야구장에 못 간 사람들이 거리에 모여 속보판으로 경기를 봐요. 여러분도 그 사이에 서 있어요.`,
    replay: (year) => `${year}년의 실제 경기를 다시 보여 드려요.`,
    note: '결과는 실제 기록이에요. 움직임은 저희가 그린 거예요.',
    failed: '경기를 불러오지 못했어요. 페이지를 다시 열어 주세요.',
    sound: (on) => `소리 ${on ? '켜짐' : '꺼짐'}`, soundName: '소리',
    stay: '켜 두기', rain: (on) => `비 ${on ? '켜짐' : '꺼짐'}`, full: '전체 화면', leave: '나가기', tap: (full) => `화면을 누르면 소리가 ${full ? '켜지고 전체 화면이 돼요' : '켜져요'}.`,
    links: { home: '야구 없는 날', lights: '마지막 불빛', numbers: '숫자들의 수비' }, linksName: '페이지',
    to1912: '1912년 마지막 이닝 보기', toNow: '지금 하는 경기 보기',
    city: ko,
    place: (c, iso) => `${ko(c)}, ${TEXT.ko.date(iso)}`,
    date: (iso) => { const [y, m, d] = ymd(iso); return `${y}년 ${m}월 ${d}일`; },
    time: (at, zone) => new Date(at).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit', timeZone: zone }),
    next: (at, c, iso) => `다음은 ${TEXT.ko.date(iso)} ${ko(c)} 경기, ${TEXT.ko.time(at)}에 시작해요.`,
    opening: ({ home, away }) => [`${josa(ko(away), '과', '와')} ${ko(home)}의 경기예요.`, `이 거리는 ${josa(ko(home), '을', '를')} 응원해요. 빨간색이 ${josa(ko(home), '이에요', '예요')}.`],
    toBat: (c) => `${ko(c)} 공격이에요.`,
    runnerGoes: '주자가 뛰어요...',
    throwTo: (base) => `${base}루로 견제구를 던져요...`,
    ballTo: (n) => `공이 ${KO_WHERE[n]} 쪽으로 가요...`,
    count: (b, s) => (s > 2 ? '삼진!' : b > 3 ? '볼넷!' : [b && `${b}볼`, s && `${s}스트라이크`].filter(Boolean).join(' ') + (b === 3 && s === 2 ? ', 풀카운트' : '')),
    stakes({ inning, half, home, bats, leader, lead, runs, left, late }) {
      const score = leader ? `${josa(ko(leader), '이', '가')} ${lead}점 앞서 있어요.` : runs ? `${runs} 대 ${runs} 동점이에요.` : '아직 점수가 없어요.', outs = `아웃 ${['', '하나', '둘', '셋'][left]}`, end = left > 1 ? '이면' : '면';
      const now = !left ? '공수 교대예요.' : late ? (half ? `${josa(ko(home), '은', '는')} ${outs}${end} 끝이에요. 거리에서는 안타를 기다려요.` : `${josa(ko(home), '은', '는')} ${outs}만 더 잡으면 이겨요. 거리에서는 아웃을 기다려요.`)
        : `${ko(bats)} 공격이에요. 거리에서는 ${half ? '안타를' : '아웃을'} 기다려요.`;
      return `${inning}회 ${half ? '말' : '초'}. ${score} ${now}`;
    },
    series({ first, leader, won, lost, last, done, game }) {
      if (first) return '월드시리즈 1차전이에요.';
      const score = `${won}승${lost ? ` ${lost}패` : ''}`;
      if (!won) return `월드시리즈 ${game}차전이에요. 아직 이긴 팀이 없어요.`;
      if (done) return `${josa(ko(leader), '이', '가')} ${josa(score, '으로', '로')} 월드시리즈에서 우승했어요!`;
      if (!leader) return `월드시리즈 ${game}차전, ${score} 동률이에요.${last ? ' 오늘 이기는 팀이 우승해요.' : ''}`;
      return `월드시리즈 ${game}차전, ${josa(ko(leader), '이', '가')} ${josa(score, '으로', '로')} 앞서 있어요.${last ? ' 한 번만 더 이기면 우승이에요.' : ''}`;
    },
    result: ({ winner, high, low, extra }) => `${extra ? `연장 ${extra}회까지 가서 ` : ''}${high} 대 ${low}, ${winner ? `${ko(winner)} 승리예요.` : '무승부예요.'}`,
    board: { balls: '볼', strikes: '스트라이크', outs: '아웃', runs: '점수', runner: '주자' },
    tag: (word, n) => (word === 'RUN' ? `${n}득점` : { BALL: '볼', STRIKE: '스트라이크', FOUL: '파울', OUT: '아웃', SAFE: '세이프', WALK: '볼넷', 'HIT HIM': '몸에 맞는 공', 'HOME RUN': '홈런', HIT: '안타', ERROR: '실책', WILD: '폭투', MISSED: '놓쳤다', CAUGHT: '잡았다', BALK: '보크', FINAL: '경기 끝' }[word]),
  },
};

// What hangs on the next pitch, from the board b.
export function stakes(T, game, b) {
  const [a, h] = b.score, bats = b.half ? game.home : game.away, behind = b.half ? a > h : h > a;
  return T.stakes({ inning: b.inning, half: b.half, home: game.home, bats, leader: a === h ? '' : h > a ? game.home : game.away, lead: Math.abs(a - h), runs: a, left: 3 - b.outs, late: b.inning >= 9 && behind });
}

export function result(T, { home, away }, { score: [a, h], inning }) {
  const tie = a === h;
  return T.result({ home, away, winner: tie ? '' : h > a ? home : away, loser: h > a ? away : home, high: Math.max(a, h), low: Math.min(a, h), extra: inning > 9 && inning });
}

// The count, once a pitch has been called; '' where the record is silent.
export const count = (T, { balls, strikes }) => (balls || strikes ? T.count(balls, strikes) : '');

// The ball is out there and the street does not know yet what came of it.
export const waitingFor = (T, p) => (p.k === 'pickoff' ? T.throwTo(p.b) : /steal/.test(p.k) ? T.runnerGoes : T.ballTo(p.w[0]));

// While the runners are still running, only the first sentence is told.
export const firstWord = (text) => text.match(/^.*?[.!]/)[0];

// How the two cities stand before game n, or after it. Every series here was played until it was won, so the most wins in a year is the number needed.
export function series(T, games, n, over) {
  const year = (g) => g.date.slice(0, 4), won = {}, all = {}, { home, away } = games[n];
  let game = 0;
  games.forEach((g, i) => {
    if (year(g) !== year(games[n])) return;
    if (i <= n) game++;
    const [a, h] = g.beats.at(-1).after.score, w = a > h ? g.away : g.home;
    if (a === h) return;
    all[w] = (all[w] ?? 0) + 1; if (i < n + !!over) won[w] = (won[w] ?? 0) + 1;
  });
  const h = won[home] ?? 0, a = won[away] ?? 0, need = Math.max(...Object.values(all)), most = Math.max(h, a);
  return T.series({ first: game === 1 && !over, leader: h === a ? '' : h > a ? home : away, won: most, lost: Math.min(h, a), last: most === need - 1, done: most === need, game });
}
