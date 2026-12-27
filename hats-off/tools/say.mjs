// What a play is told as, in each language. Both are built from the play; neither is a translation of the other.
// They say only what the scoresheet says; where that is silent, so are they. The first sentence must stand alone: it is shown while the runners run.
import { TEXT, josa } from '../js/words.js';

// An error on a ball in the air, by the only one who touched it, and not on a throw: he dropped it. A line drive may have bounced.
export const dropped = (play) => play.kind === 'error' && ['fly', 'pop'].includes(play.hit) && play.fielders.length === 1 && play.errors[0]?.how !== 'throw';

export function say(row, over, us, home, away) {
  const { play, before, after } = row, { kind, outs, moves, fielders } = play, { away: a, home: h } = after.score;
  const batter = outs.find((o) => o.runner === 'B'), took = moves.find((m) => m.from === 'B');
  const ran = moves.filter((m) => m.from !== 'B');
  const f = {
    play, kind, outs, ran, batter, runner: outs.find((o) => o.runner !== 'B'),
    on: took && took.to !== 'H' ? took.to : 0,                                        // the base the batter reached
    first: fielders.find(Boolean) ?? +(play.zone?.match(/[1-9]/)?.[0] ?? 0),          // who had the ball first, or where it went; 0 if not recorded
    thrower: fielders.length > 1 ? fielders.at(-2) : 0,
    moved: ran.length > 0, bunt: play.flags.includes('SH'),
    dropped: dropped(play), wrong: play.errors.length > 0,
    runs: a + h - before.score.home - before.score.away,
    over, us, walkOff: over && us === home, winner: h > a ? home : a > h ? away : '',
  };
  return { en: en(f), ko: ko(f) };
}

const WHO = [, 'pitcher', 'catcher', 'first baseman', 'second baseman', 'third baseman', 'shortstop', 'left fielder', 'center fielder', 'right fielder'];
const WHERE = [, 'in front of the plate', 'in front of the plate', 'to first', 'to second', 'to third', 'to short', 'to left field', 'to center field', 'to right field'];
const BASE = { 1: 'first', 2: 'second', 3: 'third', H: 'home' };

function en({ play, kind, outs, batter, runner, on, first, moved, bunt, dropped, wrong, runs, over, us, walkOff, winner }) {
  const who = WHO[first] ? `The ${WHO[first]}` : 'The fielder', where = WHERE[first] ? ` ${WHERE[first]}` : '', far = first > 6 ? 'long ' : '';
  const up = runner ? `A runner tries for ${BASE[runner.at] ?? 'more'}. Out.` : moved ? 'The runner moves up.' : '';
  let s;
  switch (kind) {
    case 'strikeout': s = batter ? 'Strike three. Out.' : 'Strike three gets away. He is safe at first.'; break;
    case 'walk': case 'intentional walk': s = 'Four balls. He walks to first.'; break;
    case 'hit by pitch': s = 'Hit by the pitch. He takes first.'; break;
    case 'homer': s = 'Home run!'; break;
    case 'single': s = `A hit${where}.`; break;
    case 'double': s = `A ${far}hit${where}.${batter ? '' : ' Two bases.'}`; break;
    case 'triple': s = `A ${far}hit${where}.${batter ? '' : ' Three bases!'}`; break;
    case 'foul error': s = `${who} misses a foul. The batter gets another chance.`; break;
    case 'interference': s = 'The catcher got in the way. The batter takes first.'; break;
    case 'steal': s = runner ? 'They try to steal two at once. One is out.' : `Steals ${BASE[play.base]}!`; break;
    case 'caught stealing': case 'picked off stealing': s = runner ? 'Tried to steal. Out.' : 'Tried to steal. A mistake, and he is safe.'; break;
    case 'pickoff': s = runner ? 'Caught off the base. Out.' : `A throw to ${BASE[play.base]}. An error! ${up || 'The runner is safe.'}`; break;
    case 'wild pitch': s = `A wild pitch. ${up}`.trim(); break;
    case 'passed ball': s = `The ball gets past the catcher. ${up}`.trim(); break;
    case 'balk': s = 'The pitcher breaks a rule. The runner moves up.'; break;
    case 'other advance': case 'indifference': s = up || 'The runner moves up.'; break;
    case 'error': s = dropped ? `${who} misses the catch!${on ? ` The batter is on ${BASE[on]}.` : ''}` : `An error!${batter ? '' : on ? ` The batter is safe at ${BASE[on]}.` : ' The batter comes all the way home.'}`; break;
    case 'fielders choice': s = runner ? `They go for the runner. Out at ${BASE[runner.at]}.` : `They go for the runner${wrong ? '. An error!' : ' and get nobody.'} Everybody is safe.`; break;
    default:
      if (outs.length === 3) s = 'Three out on one ball!';
      else if (outs.length === 2) s = batter ? 'Two out on one ball.' : 'Two runners out on one ball.';
      else if (!batter) s = `The runner is out at ${BASE[runner.at] ?? 'the base'}. The batter is safe.`;
      else if (bunt) s = `A bunt. He is out${moved ? ', and the runner moves up' : ''}.`;
      else if (batter.how === 'caught') s = `Caught by the ${WHO[first] ?? 'fielder'}.`;
      else if (play.fielders.length > 1) s = `${who} stops it. Out at first.`;
      else s = `${who} gets him. Out.`;
  }
  if (['single', 'double', 'triple', 'error'].includes(kind) && batter) s += ` ${kind === 'error' ? 'The batter' : 'He'} tries for ${BASE[batter.at]} and is out.`;
  else if (runner && ['single', 'double', 'triple', 'walk', 'strikeout', 'error'].includes(kind)) s += ` A runner is out${BASE[runner.at] ? ` at ${BASE[runner.at]}` : ''}.`;
  if (runs && !walkOff) s += runs > 1 ? ` ${us} scores ${runs}!` : ` ${us} scores.`;
  if (over) s += winner ? `${runs && walkOff ? ' The run scores.' : ''} ${winner} wins!` : ' Too dark to go on. A draw.';
  return s;
}

const KO_WHO = ['수비수', '투수', '포수', '1루수', '2루수', '3루수', '유격수', '좌익수', '중견수', '우익수'];
const KO_FAR = { 7: '왼쪽 외야로', 8: '가운데 외야로', 9: '오른쪽 외야로' };
const KO_BASE = { 1: '1루', 2: '2루', 3: '3루', H: '홈' };

function ko({ play, kind, outs, batter, runner, on, first, thrower, moved, ran, bunt, dropped, wrong, runs, over, us, walkOff, winner }) {
  const who = KO_WHO[first], city = TEXT.ko.city(us), went = ran.every((m) => m.to === 'H') ? '홈에 들어왔어요' : ran.every((m) => m.to === m.from + 1) ? '다음 루로 갔어요' : ran.length > 1 ? '진루했어요' : `${KO_BASE[ran[0].to]}까지 갔어요`;
  const up = runner ? `주자는 ${runner.at ? `${KO_BASE[runner.at]}까지` : '더'} 가려다 아웃됐어요.` : moved ? `그 틈에 주자가 ${went}.` : '';
  const hit = !first ? '안타예요!' : first < 3 ? '홈 바로 앞 안타예요.' : first < 7 ? `${who} 쪽 안타예요.` : `${who} 앞 안타예요.`;
  const long = KO_FAR[first] ? `${KO_FAR[first]} 길게 뻗는 안타예요.` : hit;
  let s;
  switch (kind) {
    case 'strikeout': s = batter ? '삼진 아웃이에요.' : '삼진인데 공이 뒤로 빠졌어요. 그 틈에 타자가 1루로 뛰어 살았어요.'; break;
    case 'walk': case 'intentional walk': s = '볼넷이에요. 타자가 1루로 걸어 나가요.'; break;
    case 'hit by pitch': s = '몸에 맞는 공이에요. 타자가 1루로 나가요.'; break;
    case 'homer': s = '홈런이에요!'; break;
    case 'single': s = hit; break;
    case 'double': s = `${long}${batter ? '' : ' 2루타!'}`; break;
    case 'triple': s = `${long}${batter ? '' : ' 3루타!'}`; break;
    case 'foul error': s = `${who}가 파울볼을 놓쳤어요. 타자가 한 번 더 칠 수 있어요.`; break;
    case 'interference': s = '포수가 타격을 방해했어요. 타자가 1루로 나가요.'; break;
    case 'steal': s = runner ? '주자 둘이 한꺼번에 뛰었어요. 한 명은 아웃이에요.' : `${KO_BASE[play.base]} 도루 성공!`; break;
    case 'caught stealing': case 'picked off stealing': s = runner ? '도루 실패, 아웃이에요.' : '도루를 하다 걸렸는데 수비 실책으로 살았어요.'; break;
    case 'pickoff': s = runner ? '견제에 걸렸어요. 주자 아웃이에요.' : `${KO_BASE[play.base]} 견제에서 실책이 나왔어요! ${up || '주자는 살았어요.'}`; break;
    case 'wild pitch': s = `폭투예요. ${up}`.trim(); break;
    case 'passed ball': s = `포수가 공을 뒤로 빠뜨렸어요. ${up}`.trim(); break;
    case 'balk': s = '보크예요. 투수가 규칙을 어겨서 주자가 한 루씩 가요.'; break;
    case 'other advance': case 'indifference': s = runner ? up : `주자가 ${went}.`; break;
    case 'error': s = dropped ? `${who}가 공을 놓쳤어요!${on ? ` 타자는 ${KO_BASE[on]}까지 갔어요.` : ''}` : `실책이에요!${batter ? '' : on ? ` 타자는 ${KO_BASE[on]}에서 살았어요.` : ' 타자가 홈까지 들어왔어요.'}`; break;
    case 'fielders choice': s = runner ? `타자 대신 앞 주자를 노렸어요. ${KO_BASE[runner.at]}에서 아웃이에요.` : `앞 주자를 ${wrong ? '노리다 실책이 나왔어요!' : '노렸지만 아웃을 못 잡았어요.'} 모두 살았어요.`; break;
    default:
      if (outs.length === 3) s = '공 하나에 아웃 셋, 삼중살이에요!';
      else if (outs.length === 2) s = batter ? '공 하나에 아웃 둘, 병살이에요.' : '주자 둘이 한꺼번에 아웃됐어요. 병살이에요.';
      else if (!batter) s = `주자는 ${runner.at ? `${KO_BASE[runner.at]}에서 ` : ''}아웃, 타자는 살았어요.`;
      else if (bunt) s = moved ? `희생번트예요. 타자는 아웃되고 주자는 ${went}.` : '번트를 댔지만 아웃이에요.';
      else if (batter.how === 'caught') s = `${who}가 잡았어요. 아웃이에요.`;
      else if (thrower && play.fielders.length === 2 && [undefined, null, 'ground'].includes(play.hit)) s = `${who} 땅볼, 1루에서 아웃이에요.`;
      else if (thrower) s = `${KO_WHO[thrower]}가 1루로 던져서 아웃이에요.`;
      else s = `${who}가 타자를 직접 아웃시켰어요.`;
  }
  if (['single', 'double', 'triple', 'error'].includes(kind) && batter) s += ` 타자는 ${KO_BASE[batter.at]}까지 가려다 아웃됐어요.`;
  else if (runner && ['single', 'double', 'triple', 'walk', 'strikeout', 'error'].includes(kind)) s += ` 주자 한 명은 ${runner.at ? `${KO_BASE[runner.at]}에서 ` : ''}아웃됐어요.`;
  if (runs && !walkOff) s += ` ${josa(city, '이', '가')} ${runs}점을 냈어요${runs > 1 ? '!' : '.'}`;
  if (over) s += winner ? `${runs && walkOff ? ' 주자가 홈에 들어와요!' : ''} ${josa(TEXT.ko.city(winner), '이', '가')} 이겼어요!` : ' 날이 어두워져서 여기까지예요. 무승부예요.';
  return s;
}
