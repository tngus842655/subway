// 게임 규칙. 화면과 상관없는 계산만 둔다. (브라우저와 node 양쪽에서 쓴다)
//
// 열차 한 판은 시드 하나로 전부 정해진다. 승객이 어디서 내리고 무슨 행동을 할지도
// 출발 전에 미리 뽑아 두기 때문에, 같은 날짜면 누구에게나 같은 열차가 나온다.

const SEAT_COUNT = 7;
const RIDE_STOPS = 12;  // 내가 타고 가는 정거장 수
const TURNS = RIDE_STOPS - 1; // 자리를 고르는 횟수. 내가 내릴 역에서 나는 자리는 소용없으니 하나 적다
const REACH = 2;        // 한 역에 옮길 수 있는 칸 수
const START_SEAT = 3;   // 가운데 자리 앞에서 시작한다
const FARTHEST = 26;    // 승객이 타고 가는 최대 정거장 수. 클수록 자리가 덜 나서 어려워진다

// 2호선 본선, 내선순환 순서
const LINE = [
  "시청", "을지로입구", "을지로3가", "을지로4가", "동대문역사문화공원", "신당", "상왕십리", "왕십리",
  "한양대", "뚝섬", "성수", "건대입구", "구의", "강변", "잠실나루", "잠실", "잠실새내", "종합운동장",
  "삼성", "선릉", "역삼", "강남", "교대", "서초", "방배", "사당", "낙성대", "서울대입구", "봉천", "신림",
  "신대방", "구로디지털단지", "대림", "신도림", "문래", "영등포구청", "당산", "합정", "홍대입구", "신촌",
  "이대", "아현", "충정로",
];

// 창밖 풍경. 두 역이 모두 지상이면 도시, 한강을 건너는 구간이면 강, 나머지는 터널
const GROUND = new Set(["한양대", "뚝섬", "성수", "건대입구", "구의", "강변", "잠실나루", "신대방", "구로디지털단지", "대림"]);
const RIVER = ["강변-잠실나루", "잠실나루-강변", "당산-합정", "합정-당산"];

// 옷차림. spots가 있으면 그 역에서 내릴 가능성이 높다.
const TYPES = [
  { id: "varsity", name: "과잠 입은 대학생", spots: ["서울대입구", "신촌", "이대", "한양대", "건대입구", "홍대입구"] },
  { id: "suit", name: "정장 입은 직장인", spots: ["시청", "을지로입구", "강남", "역삼", "선릉", "삼성"] },
  { id: "suitcase", name: "캐리어 든 여행객", spots: ["홍대입구", "강변"] },
  { id: "hiker", name: "등산복 입은 사람", spots: ["사당", "낙성대", "서울대입구"] },
  { id: "fan", name: "응원봉 든 팬", spots: ["종합운동장"] },
  { id: "check", name: "체크 셔츠 입은 개발자", spots: ["구로디지털단지", "선릉", "성수"] },
  { id: "hoodie", name: "후드티 입은 사람", spots: [] },
  { id: "knit", name: "줄무늬 니트 입은 사람", spots: [] },
  { id: "puffer", name: "패딩 입은 사람", spots: [] },
  { id: "uniform", name: "교복 입은 학생", spots: [] },
];
const PLAIN_TYPES = TYPES.filter((t) => t.spots.length === 0);

// 행동. label은 자리 아래 짧은 글, text는 자세한 설명
const ACTS = {
  bag:     { label: ["가방", "챙김"],     text: "가방을 끌어안고 챙겼어요." },
  station: { label: ["역 이름", "확인"],  text: "고개를 들어 역 이름을 확인했어요." },
  pocket:  { label: ["폰을", "넣음"],     text: "보던 휴대폰을 주머니에 넣었어요." },
  edge:    { label: ["자세", "고침"],     text: "엉덩이를 앞으로 빼고 고쳐 앉았어요." },
  map:     { label: ["노선도", "봄"],     text: "노선도를 손으로 짚어 봤어요." },
  clock:   { label: ["시계", "봄"],       text: "손목시계를 봤어요." },
  wake:    { label: ["잠에서", "깸"],     text: "졸다가 번쩍 눈을 떴어요." },
  sleep:   { label: ["졸고", "있음"],     text: "고개를 떨구고 졸고 있어요." },
  video:   { label: ["영상", "보는 중"],  text: "영상을 보고 있어요." },
  text:    { label: ["폰", "보는 중"],    text: "휴대폰을 보고 있어요." },
  book:    { label: ["책", "읽는 중"],    text: "책을 읽고 있어요." },
  music:   { label: ["음악", "듣는 중"],  text: "눈을 감고 음악을 듣고 있어요." },
};
const RESTS = ["sleep", "video", "text", "book", "music"];

// 남은 정거장 수에 따라 나오는 행동의 비율. rest는 그 사람이 평소 하던 일
const ODDS = {
  next:   { bag: 24, station: 20, pocket: 20, edge: 13, map: 6, clock: 5, wake: 6, rest: 6 },
  soon:   { bag: 6, station: 9, pocket: 6, edge: 5, map: 17, clock: 14, wake: 9, rest: 34 },
  far:    { bag: 3, station: 4, pocket: 3, edge: 4, map: 5, clock: 6, wake: 5, rest: 70 },
  fidget: { bag: 14, station: 12, pocket: 10, edge: 12, map: 8, clock: 7, wake: 2, rest: 35 }, // 멀었는데도 부산한 사람
  sudden: { wake: 25, clock: 10, rest: 65 }, // 아무 티도 안 내다가 갑자기 내리는 사람
};

// 시드 난수. 자바의 new Random(seed)처럼 시드가 같으면 늘 같은 순서로 나온다. (mulberry32)
function makeRandom(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min, max) => min + Math.floor(next() * (max - min + 1));
  const pick = (list) => list[int(0, list.length - 1)];
  const weighted = (odds) => {
    const entries = Object.entries(odds);
    let left = next() * entries.reduce((sum, [, w]) => sum + w, 0);
    for (const [key, w] of entries) {
      left -= w;
      if (left < 0) return key;
    }
    return entries[entries.length - 1][0];
  };
  return { next, int, pick, weighted };
}

function pickAct(rnd, person, left, before) {
  let odds = left === 1 ? ODDS.next : left <= 3 ? ODDS.soon : ODDS.far;
  if (person.habit === "sudden" && left <= 3) odds = left === 1 ? ODDS.sudden : ODDS.far;
  if (person.habit === "fidget" && left > 1) odds = ODDS.fidget;
  const act = rnd.weighted(odds);
  if (act === "rest") return person.rest;
  if (act === "wake" && before !== "sleep") return left === 1 ? "station" : "clock"; // 자던 사람만 깰 수 있다
  return act;
}

// from번째 구간부터 앉아 있다가 until번째 정거장에서 내리는 승객
// taken은 이미 앉아 있는 사람들의 옷차림. 되도록 겹치지 않게 뽑는다.
function makePerson(rnd, id, from, until, stops, taken) {
  const goal = stops[until];
  const matching = goal ? TYPES.filter((t) => t.spots.includes(goal)) : [];
  const pickType = (list) => {
    const fresh = list.filter((t) => !taken.has(t.id));
    return rnd.pick(fresh.length ? fresh : list);
  };
  const roll = rnd.next();
  let type;
  if (matching.length && roll < 0.6) type = pickType(matching);
  else if (roll < 0.75) type = pickType(PLAIN_TYPES);
  else type = pickType(TYPES);

  const person = {
    id, from, until,
    type: type.id,
    name: type.name,
    habit: rnd.weighted({ calm: 58, fidget: 24, sudden: 18 }),
    rest: rnd.pick(RESTS),
    look: { hair: rnd.int(0, 4), hairColor: rnd.int(0, 3), skin: rnd.int(0, 2), color: rnd.int(0, 3), pants: rnd.int(0, 3) },
    acts: [],
  };
  let before = person.rest;
  for (let turn = from; turn < Math.min(until, RIDE_STOPS); turn++) {
    before = pickAct(rnd, person, until - turn, before);
    person.acts.push(before);
  }
  return person;
}

function drawRide(rnd) {
  const start = rnd.int(0, LINE.length - 1);
  const step = rnd.next() < 0.5 ? 1 : -1;
  const stops = [];
  for (let i = 0; i <= RIDE_STOPS; i++) stops.push(LINE[(start + step * i + LINE.length * 2) % LINE.length]);

  let id = 0;
  // seats[자리][구간] = 그 구간에 앉아 있는 승객
  const seats = [];
  for (let s = 0; s < SEAT_COUNT; s++) {
    const timeline = [];
    const takenAt = (turn) => new Set(seats.map((other) => other[turn].type));
    // 처음 앉아 있는 사람은 적어도 한 번은 지켜볼 수 있게 두 정거장 뒤부터 내린다
    let person = makePerson(rnd, id++, 0, rnd.int(2, FARTHEST), stops, takenAt(0));
    for (let turn = 0; turn < RIDE_STOPS; turn++) {
      if (person.until === turn) person = makePerson(rnd, id++, turn, turn + rnd.int(3, FARTHEST), stops, takenAt(turn));
      timeline.push(person);
    }
    seats.push(timeline);
  }
  return { stops, clockwise: step === 1, seats };
}

// 구간이 끝나고 도착한 역에서 내리는 자리들
function leavingSeats(ride, turn) {
  const list = [];
  for (let s = 0; s < SEAT_COUNT; s++) if (ride.seats[s][turn].until === turn + 1) list.push(s);
  return list;
}

// 이 열차에서 가장 빨리 앉을 수 있었던 정거장 수
function bestStops(ride) {
  let reachable = new Set([START_SEAT]);
  for (let turn = 0; turn < TURNS; turn++) {
    const next = new Set();
    for (const seat of reachable)
      for (let s = Math.max(0, seat - REACH); s <= Math.min(SEAT_COUNT - 1, seat + REACH); s++) next.add(s);
    if (leavingSeats(ride, turn).some((s) => next.has(s))) return turn + 1;
    reachable = next;
  }
  return null;
}

function isFair(ride) {
  const best = bestStops(ride);
  if (best === null || best > 4) return false; // 늦어도 네 번째 역에서는 기회가 온다
  let total = 0;
  for (let turn = 0; turn < TURNS; turn++) total += leavingSeats(ride, turn).length;
  return total >= 3 && total <= 7;
}

function makeRide(seed) {
  const rnd = makeRandom(seed);
  let ride;
  do ride = drawRide(rnd); while (!isFair(ride));
  return ride;
}

// 지금까지 고른 자리 목록으로 현재 상태를 계산한다. 새로고침해도 이어서 할 수 있다.
function replay(ride, picks) {
  let seat = START_SEAT;
  for (let turn = 0; turn < picks.length; turn++) {
    seat = picks[turn];
    if (leavingSeats(ride, turn).includes(seat)) return { status: "seated", seat, turn, stood: turn + 1 };
  }
  if (picks.length >= TURNS) return { status: "failed", seat, turn: TURNS, stood: RIDE_STOPS };
  return { status: "riding", seat, turn: picks.length, stood: picks.length };
}

function sceneBetween(a, b) {
  if (RIVER.includes(a + "-" + b)) return "river";
  return GROUND.has(a) && GROUND.has(b) ? "city" : "tunnel";
}

// 한국 날짜. 해외에서 열어도 같은 열차가 나오게 한다.
function koreaDate(now = Date.now()) {
  return new Date(now + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

const dateSeed = (date) => Number(date.replaceAll("-", ""));

if (typeof module !== "undefined") {
  module.exports = { SEAT_COUNT, RIDE_STOPS, TURNS, REACH, START_SEAT, LINE, TYPES, ACTS, makeRide, makeRandom, leavingSeats, bestStops, replay, sceneBetween, koreaDate, dateSeed };
}
