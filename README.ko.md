# 야구 없는 날

**오늘 경기가 없어도, 야구팬이 할 것 세 가지.** · [English](README.md)

**[브라우저에서 바로 열기](https://yujinedu.github.io/rain-delay/?lang=ko)**: 설치도, 가입도, 광고도 없습니다. 모두 실제 경기의 기록으로 만들었습니다. 영어 이름은 Rain Delay, 비로 경기가 멈춘 시간이라는 뜻입니다.

<table>
<tr>
<td width="33%"><a href="https://yujinedu.github.io/rain-delay/lights-out/?lang=ko"><img src="media/lights-out.ko.gif" alt="수천 개의 작은 야구장에서 불이 하나씩 꺼진다"></a></td>
<td width="33%"><a href="https://yujinedu.github.io/rain-delay/hats-off/?lang=ko#1912"><img src="media/hats-off.ko.gif" alt="속보판 앞에 모인 군중이 모자를 던진다"></a></td>
<td width="33%"><a href="https://yujinedu.github.io/rain-delay/by-the-numbers/?lang=ko"><img src="media/by-the-numbers.ko.gif" alt="숫자 6, 4, 3이 병살을 만든다"></a></td>
</tr>
<tr>
<td valign="top"><b><a href="https://yujinedu.github.io/rain-delay/lights-out/?lang=ko">마지막 불빛</a></b><br><b>퍼펙트게임 도전 4,860번 중 몇 번이 성공할까요?</b> 맞혀 본 다음, 2010년의 모든 경기가 동시에 시작하는 것을 보세요. 타자가 출루하면 그 구장의 불이 꺼집니다. 90초면 끝납니다.<br><br><b>오늘 밤</b>을 누르면 지금 열리는 경기로 바뀝니다. 아직 아무도 내보내지 않은 팀이 있을까요?</td>
<td valign="top"><b><a href="https://yujinedu.github.io/rain-delay/hats-off/?lang=ko">모자를 던져라</a></b><br><b>누가 이길지 모른 채 월드시리즈를 따라가 보세요.</b> 라디오가 없던 시절, 사람들은 거리에 모여 속보판으로 경기를 봤습니다. 그 군중 뒤에 서 보세요. 모자가 소식을 알려 줍니다.<br><br><a href="https://yujinedu.github.io/rain-delay/hats-off/?lang=ko#1912">1912년의 마지막 이닝</a>부터 보세요. 2분이면 됩니다.</td>
<td valign="top"><b><a href="https://yujinedu.github.io/rain-delay/by-the-numbers/?lang=ko">숫자들의 수비</a></b><br><b>플레이를 만들고, 실제로 몇 번 나왔는지 보세요.</b> 야구 기록지에서는 수비수를 번호로 적습니다. <code>6-4-3</code>은 병살입니다. 여기서는 숫자들이 직접 수비를 합니다.<br><br>13,214경기에서 한 번도 안 나온 플레이도 찾아보세요. 움직이는 SVG로 저장할 수 있습니다.</td>
</tr>
</table>

직접 던지고 치고 싶다면 [야구 도장깨기](https://yujinedu.github.io/last-licks/)를 해 보세요. 40개 팀을 하나씩 이겨 나가는 한 이닝짜리 브라우저 게임입니다.

## 켜 두기

<a href="https://yujinedu.github.io/rain-delay/hats-off/?lang=ko#on"><img src="media/rain.ko.gif" alt="비 오는 거리. 우산을 쓴 군중 앞 속보판에서 월드시리즈가 이어진다" width="100%"></a>

**[비 오는 거리를 화면에 켜 두세요](https://yujinedu.github.io/rain-delay/hats-off/?lang=ko#on)**: 화면을 한 번 누르면 전체 화면이 되고, 빗소리와 군중의 웅성거림이 들립니다. 1910년부터 1920년까지의 월드시리즈가 공 하나씩 이어지고,
열여섯 시간이 지나야 처음으로 돌아갑니다. 켜 둔 동안 화면은 꺼지지 않습니다. 켜 둔 사람은 모두 같은 순간에 같은 공을 봅니다. 비는 버튼 하나로 그칩니다.

## 무엇이 진짜인가요

결과는 진짜입니다. 아웃, 안타, 볼넷, 실책, 볼카운트, 점수는 모두 [Retrosheet](https://www.retrosheet.org)의 기록이고, "오늘 밤"만 MLB의 공개 일정에서 읽습니다.
**움직임은 저희가 그린 것입니다.** 기록지에는 누가 공을 잡았는지는 있어도, 공이 얼마나 빨랐는지는 없습니다. 비도 저희가 내리게 했습니다.

## 실행하기

```sh
git clone https://github.com/YUjinEDU/rain-delay
cd rain-delay
python3 -m http.server 8000
```

그다음 <http://127.0.0.1:8000>을 여세요. 테스트는 Node 24에서 `npm test`로 돌립니다. 따로 설치할 것은 없습니다.

프레임워크도, 빌드 과정도, 의존 라이브러리도 없습니다.

## 가져다 쓰기

내 웹페이지에 플레이 넣기:

```html
<script type="module" src="https://yujinedu.github.io/rain-delay/by-the-numbers/ball-play.js"></script>
<ball-play code="6-4-3 DP"></ball-play>
```

기록지 해독기 [`core/`](core/)는 Retrosheet 기록 파일을 읽어 누가 공을 만졌는지, 누가 아웃됐는지, 플레이 앞뒤의 상황이 어땠는지 알려 줍니다. 파일 하나이고 의존 라이브러리가 없습니다.
13,279경기, 1,055,881개 플레이를 Retrosheet의 결과표와 하나씩 비교했고, 틀린 점수나 읽지 못한 부호는 없었습니다.

## 함께 만들기

시즌 추가, 유명한 이닝 추가, 번역, 숫자들이 어색하게 연기하는 플레이 제보를 기다립니다. 방법은 [CONTRIBUTING.md](CONTRIBUTING.md)에 있습니다.

## 출처

> The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at "www.retrosheet.org".

"오늘 밤"은 버튼을 눌렀을 때만 방문자의 브라우저가 MLB의 공개 일정을 읽고, 아무것도 저장하지 않습니다. 그 데이터는 MLB Advanced Media의 것이며
[개인적, 비상업적, 소량 이용](http://gdx.mlb.com/components/copyright.txt)만 허용됩니다. 이 프로젝트는 MLB나 어느 구단과도 관계가 없습니다.

코드: [MIT](LICENSE). 코드와 그림에 적용되며 경기 기록에는 적용되지 않습니다. 글꼴은 SIL Open Font License를 따르고, 자세한 출처는 각 페이지의 `CREDITS.md`에 있습니다.
