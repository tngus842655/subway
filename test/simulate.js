// 난이도 확인용. node test/simulate.js
// 여러 방식으로 수천 판을 돌려서 성공률과 평균 정거장 수를 본다.
const assert = require("node:assert");
const R = require("../ride.js");

const STRONG = { bag: 5, pocket: 5, station: 4.5, edge: 3.5, wake: 2, map: 1.8, clock: 1.6 };
const inReach = (seat) => [...Array(R.SEAT_COUNT).keys()].filter((s) => Math.abs(s - seat) <= R.REACH);

const players = {
  "가만히 서 있기": () => (ride, turn, seat) => seat,
  "아무 데나 옮기기": () => { const rnd = R.makeRandom(7); return (ride, turn, seat) => rnd.pick(inReach(seat)); },
  // 지금 보이는 행동만 보고 고르는 사람
  "행동만 보기": () => (ride, turn, seat) => {
    let best = seat, score = -1;
    for (const s of inReach(seat)) {
      const p = ride.seats[s][turn];
      const v = (STRONG[p.acts[turn - p.from]] || 0) + (s === seat ? 0.5 : 0);
      if (v > score) { score = v; best = s; }
    }
    return best;
  },
  // 옷차림과 지난 행동(자주 부산했는지)까지 보는 사람
  "옷차림과 지난 행동까지": () => (ride, turn, seat) => {
    let best = seat, score = -1;
    for (const s of inReach(seat)) {
      const p = ride.seats[s][turn];
      const seen = p.acts.slice(0, turn - p.from + 1);
      const alarms = seen.slice(0, -1).filter((a) => STRONG[a] >= 3.5).length;
      let v = (STRONG[seen[seen.length - 1]] || 0.4) / (1 + alarms * 0.9);
      const spots = R.TYPES.find((t) => t.id === p.type).spots;
      if (spots.includes(ride.stops[turn + 1])) v += 4;
      if (Math.abs(s - 3) < Math.abs(seat - 3)) v += 0.2;
      if (v > score) { score = v; best = s; }
    }
    return best;
  },
};

// 규칙이 깨지지 않는지 확인
for (let i = 0; i < 3000; i++) {
  const ride = R.makeRide(i);
  assert.deepStrictEqual(ride, R.makeRide(i), "시드가 같으면 같은 열차여야 한다");
  assert.strictEqual(ride.stops.length, R.RIDE_STOPS + 1);
  for (const timeline of ride.seats)
    timeline.forEach((p, turn) => {
      assert.ok(p.from <= turn && turn < p.until, "내린 사람이 앉아 있으면 안 된다");
      assert.ok(R.ACTS[p.acts[turn - p.from]], "구간마다 행동이 있어야 한다");
      if (p.acts[turn - p.from] === "wake" && turn > p.from) assert.strictEqual(p.acts[turn - p.from - 1], "sleep");
    });
  assert.strictEqual(R.leavingSeats(ride, 0).length, 0, "첫 역에서는 아무도 내리지 않는다");
}
assert.strictEqual(new Set(R.LINE).size, 43);
for (const t of R.TYPES) for (const s of t.spots) assert.ok(R.LINE.includes(s), s);
assert.strictEqual(R.koreaDate(Date.UTC(2026, 11, 28, 15, 0)), "2026-12-29");
console.log("규칙 검사 통과\n");

const GAMES = 5000;
for (const [name, make] of Object.entries(players)) {
  const choose = make();
  let wins = 0, sum = 0;
  const hist = Array(R.RIDE_STOPS + 1).fill(0);
  for (let i = 0; i < GAMES; i++) {
    const ride = R.makeRide(100000 + i);
    const picks = [];
    let state = R.replay(ride, picks);
    while (state.status === "riding") {
      picks.push(choose(ride, state.turn, state.seat));
      state = R.replay(ride, picks);
    }
    if (state.status === "seated") { wins++; sum += state.stood; hist[state.stood]++; }
  }
  console.log(`${name}: 성공 ${(wins / GAMES * 100).toFixed(0)}%, 앉기까지 평균 ${(sum / wins).toFixed(1)}정거장`);
  console.log("  " + hist.slice(1).map((n, i) => `${i + 1}:${(n / GAMES * 100).toFixed(0)}%`).join(" "));
}

let best = 0;
for (let i = 0; i < GAMES; i++) best += R.bestStops(R.makeRide(100000 + i));
console.log(`\n이론상 최단 평균 ${(best / GAMES).toFixed(1)}정거장`);
