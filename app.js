// 화면과 진행. 규칙은 ride.js, 그림은 people.js에 있다.

const $ = (id) => document.getElementById(id);
const calmMotion = matchMedia("(prefers-reduced-motion: reduce)");
const wait = (ms) => new Promise((done) => setTimeout(done, calmMotion.matches ? ms * 0.4 : ms));
const ME = { type: "me", look: { hair: 0, hairColor: 0, skin: 0, color: 0, pants: 0 } };

// ---------- 저장 (이 브라우저에만 남는다) ----------
const STORE_KEY = "subway-seat";
let store = { date: null, picks: [], done: false, streak: 0, lastWin: null, best: null };
try { store = { ...store, ...JSON.parse(localStorage.getItem(STORE_KEY)) }; } catch { /* 저장 공간을 못 쓰면 기록 없이 진행 */ }
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* 위와 같음 */ }
}
const dayBefore = (date) => new Date(Date.parse(date) - 86400000).toISOString().slice(0, 10);
const korDate = (date) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일`;

// ---------- 진행 상태 ----------
let mode = "daily";
let date = koreaDate();
let ride = null;
let picks = [];
let seat = START_SEAT;  // 내가 서 있는 자리
let look = START_SEAT;  // 설명을 보고 있는 자리
let busy = false;

const seatButtons = [];
for (let i = 0; i < SEAT_COUNT; i++) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "seat";
  button.style.setProperty("--i", i);
  button.innerHTML = `<div class="strap">${drawStrap()}</div><div class="person"></div><span class="label"></span>`;
  button.addEventListener("click", () => choose(i));
  $("seats").append(button);
  seatButtons.push(button);
}

const personAt = (s, turn) => ride.seats[s][turn];
const actAt = (s, turn) => { const p = personAt(s, turn); return p.acts[turn - p.from]; };
// 받침이 있으면 "이", 없으면 "가"
const subjectMark = (word) => ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? "이" : "가");
const origin = () => (picks.length ? picks[picks.length - 1] : START_SEAT);

function showSection(id) {
  for (const name of ["intro", "turn", "result"]) $(name).hidden = name !== id;
  $("route").hidden = id === "intro";
  $("car").classList.toggle("idle", id === "intro");
  $("seats").inert = id !== "turn";
}

function setLabel(s, lines) {
  const label = seatButtons[s].querySelector(".label");
  label.replaceChildren(...lines.flatMap((text, i) => (i ? [document.createElement("br"), text] : [text])));
}
function paintSeat(s, person, act) {
  seatButtons[s].querySelector(".person").innerHTML = drawSeat(person, act);
  if (ACTS[act]) setLabel(s, ACTS[act].label);
}

function drawRoute(stood, seated) {
  const items = ride.stops.map((_, i) => {
    const li = document.createElement("li");
    if (i <= stood) li.className = "stood";
    else if (seated) li.className = "sat";
    else if (i === stood + 1) li.className = "next";
    return li;
  });
  $("stops").replaceChildren(...items);
  $("routeStart").textContent = ride.stops[0];
  $("routeEnd").textContent = `${ride.stops[RIDE_STOPS]}에서 내려요`;
  $("routeLeft").textContent = seated || stood === RIDE_STOPS ? "" : `${RIDE_STOPS - stood}정거장 남음`;
}

// ---------- 한 구간 ----------
function choose(s) {
  if (busy || $("turn").hidden) return;
  look = s;
  if (Math.abs(s - origin()) <= REACH) seat = s;
  drawChoice();
}

function drawChoice() {
  const turn = picks.length;
  seatButtons.forEach((button, s) => {
    const far = Math.abs(s - origin()) > REACH;
    button.classList.toggle("here", s === seat);
    button.classList.toggle("look", s === look);
    button.classList.toggle("far", far);
    button.setAttribute("aria-pressed", s === seat);
    button.setAttribute("aria-label", `${s + 1}번 자리, ${personAt(s, turn).name}, ${ACTS[actAt(s, turn)].label.join(" ")}${far ? ", 이번에는 갈 수 없음" : ""}`);
  });

  const person = personAt(look, turn);
  $("who").textContent = person.name;
  $("act").textContent = ACTS[actAt(look, turn)].text;
  const before = person.acts.slice(0, turn - person.from).map((a) => ACTS[a].label.join(" "));
  if (look !== seat) $("past").textContent = "두 칸보다 멀어서 이번 역에는 갈 수 없어요.";
  else if (before.length) $("past").textContent = `지난 행동: ${before.slice(-4).join(" → ")}`;
  else $("past").textContent = turn === 0 ? "아직 지켜본 적이 없어요." : "방금 탄 사람이에요.";
  $("go").textContent = seat === origin() ? "그대로 다음 역으로" : "옮겨서 다음 역으로";
}

function drawTurn(news, arrived = []) {
  const turn = picks.length;
  seat = look = origin();
  $("car").dataset.scene = sceneBetween(ride.stops[turn], ride.stops[turn + 1]);
  $("led").textContent = `다음 역은 ${ride.stops[turn + 1]}`;
  seatButtons.forEach((button, s) => {
    button.classList.remove("out", "in", "mine");
    paintSeat(s, personAt(s, turn), actAt(s, turn));
    if (arrived.includes(s)) button.classList.add("in");
  });
  $("news").textContent = news;
  drawRoute(turn, false);
  drawChoice();
  showSection("turn");
}

const slide = (from, to) => $("platform").animate(
  [{ transform: `translateX(${from}%)` }, { transform: `translateX(${to}%)` }],
  { duration: calmMotion.matches ? 1 : 600, easing: from ? "ease-out" : "ease-in", fill: "forwards" },
).finished.catch(() => {}); // 도중에 새 판을 시작하면 취소되는데, 오류로 남기지 않는다

async function goNext() {
  if (busy) return;
  busy = true;
  $("go").setAttribute("aria-disabled", "true");
  const turn = picks.length;
  const stop = ride.stops[turn + 1];
  look = seat;
  drawChoice(); // picks에 넣기 전에 그려야 다음 구간의 행동이 미리 보이지 않는다
  $("go").textContent = "이동 중";
  picks.push(seat);
  if (mode === "daily") { store.picks = picks.slice(); save(); }

  const state = replay(ride, picks);
  const leaving = leavingSeats(ride, turn);
  await wait(500);
  $("led").textContent = `이번 역은 ${stop}`;
  $("platformName").textContent = stop;
  await slide(101, 0);
  for (const s of leaving) {
    seatButtons[s].classList.add("out");
    setLabel(s, ["내림"]);
  }
  await wait(leaving.length ? 1050 : 450);

  if (state.status !== "riding") {
    // 판이 끝나는 역에서 같이 빈 자리에는 다른 사람이 앉는다
    for (const s of leaving) {
      seatButtons[s].classList.remove("out");
      seatButtons[s].classList.add("in");
      paintSeat(s, personAt(s, turn + 1), actAt(s, turn + 1));
    }
  }
  if (state.status === "seated") {
    sitDown(seat);
    await wait(700);
  }
  if (state.status === "failed") {
    // 마지막 한 정거장은 고를 것 없이 달려서 내가 내릴 역에 멈춘다
    const end = ride.stops[RIDE_STOPS];
    await slide(0, -101);
    $("car").dataset.scene = sceneBetween(stop, end);
    $("led").textContent = `다음 역은 ${end}`;
    await wait(900);
    $("led").textContent = `이번 역은 ${end}`;
    $("platformName").textContent = end;
    await slide(101, 0);
  } else slide(0, -101);
  busy = false;
  $("go").removeAttribute("aria-disabled");
  if (state.status !== "riding") return finish(state);

  const names = leaving.map((s) => personAt(s, turn).name).join(", ");
  drawTurn(leaving.length ? `${stop}역에서 ${names}${subjectMark(names)} 내렸어요.` : `${stop}역에서는 아무도 안 내렸어요.`, leaving);
}

function sitDown(s) {
  paintSeat(s, ME, "me");
  setLabel(s, ["앉았다"]);
  seatButtons[s].classList.add("in", "mine");
}

// ---------- 결과 ----------
function finish(state) {
  if (mode === "daily" && !store.done) {
    store.done = true;
    if (state.status === "seated") {
      store.streak = store.lastWin === dayBefore(date) ? store.streak + 1 : 1;
      store.lastWin = date;
      store.best = store.best === null ? state.stood : Math.min(store.best, state.stood);
    } else store.streak = 0;
    save();
  }
  drawResult(state);
  $("resultTitle").focus({ preventScroll: true });
}

// 바로 옆자리가 났던 마지막 역
function nearMiss() {
  for (let turn = picks.length - 1; turn >= 0; turn--)
    if (leavingSeats(ride, turn).some((s) => Math.abs(s - picks[turn]) === 1)) return ride.stops[turn + 1];
  return null;
}

function drawResult(state) {
  const seated = state.status === "seated";
  const [start, end] = [ride.stops[0], ride.stops[RIDE_STOPS]];
  const best = bestStops(ride);
  const miss = nearMiss();

  $("resultMode").textContent = mode === "daily" ? `${korDate(date)} 열차` : "연습 판";
  $("resultTitle").textContent = seated ? `${state.stood}정거장 만에 앉았어요` : "끝까지 서서 갔어요";
  $("resultText").textContent = seated
    ? `${ride.stops[state.stood]}역에서 자리가 났어요. ${end}역까지 남은 ${RIDE_STOPS - state.stood}정거장은 앉아서 가요.`
    : `${start}역에서 ${end}역까지 ${RIDE_STOPS}정거장을 서서 왔어요.${miss ? ` ${miss}역에서 바로 옆자리가 났었는데 아깝네요.` : ""}`;
  $("resultBest").textContent = seated && state.stood === best
    ? "이 열차에서 가장 빨리 앉을 수 있는 기록이에요."
    : `가장 빨리 앉았다면 ${best}정거장 만이었어요.`;

  const today = koreaDate();
  const alive = store.lastWin === today || store.lastWin === dayBefore(today);
  $("records").hidden = mode !== "daily";
  $("streak").textContent = `${alive ? store.streak : 0}일`;
  $("best").textContent = store.best === null ? "아직 없음" : `${store.best}정거장`;

  const dailyDone = store.date === today && store.done;
  $("toDaily").hidden = dailyDone;
  $("tomorrow").hidden = !dailyDone;
  $("copy").textContent = "결과 복사";
  $("copyText").hidden = true;

  $("led").textContent = seated ? "남은 길은 앉아서 가요" : `이번 역은 ${end}`;
  if (seated) $("car").dataset.scene = sceneBetween(ride.stops[state.stood], ride.stops[state.stood + 1]);
  drawRoute(state.stood, seated);
  for (const button of seatButtons) button.classList.remove("look", "far", "here");
  showSection("result");
}

function resultText() {
  const state = replay(ride, picks);
  const seated = state.status === "seated";
  const lines = [
    `지하철 빈자리 눈치게임 ${mode === "daily" ? korDate(date) : "연습 판"}`,
    `2호선 ${ride.stops[0]} → ${ride.stops[RIDE_STOPS]}`,
    seated ? `${state.stood}정거장 만에 앉음` : `${RIDE_STOPS}정거장 내내 서서 감`,
    `서서 ${"■".repeat(state.stood)}${seated ? ` 앉아서 ${"□".repeat(RIDE_STOPS - state.stood)}` : ""}`,
  ];
  if (location.protocol === "https:") lines.push(location.origin + location.pathname); // 내 PC에서 열었을 때는 주소를 넣지 않는다
  return lines.join("\n");
}

async function copyResult() {
  const text = resultText();
  try {
    await navigator.clipboard.writeText(text);
    $("copy").textContent = "복사했어요";
    setTimeout(() => { $("copy").textContent = "결과 복사"; }, 2000);
  } catch {
    // 복사가 막힌 브라우저에서는 직접 복사할 수 있게 글을 보여 준다
    $("copyText").value = text;
    $("copyText").hidden = false;
    $("copyText").focus();
    $("copyText").select();
  }
}

// ---------- 시작 ----------
const hidePlatform = () => $("platform").getAnimations().forEach((a) => a.cancel());

function startDaily() {
  if (busy) return;
  hidePlatform();
  mode = "daily";
  date = koreaDate();
  ride = makeRide(dateSeed(date));
  if (store.date !== date) {
    Object.assign(store, { date, picks: [], done: false });
    save();
  }
  picks = store.picks.slice();
  const state = replay(ride, picks);
  if (state.status === "riding") {
    drawTurn(picks.length ? "타고 가던 열차를 이어서 가요." : `${ride.stops[0]}역에서 탔어요. 빈자리가 없네요.`);
  } else {
    // 이미 끝낸 열차는 마지막 장면과 결과를 다시 보여 준다
    for (let s = 0; s < SEAT_COUNT; s++) paintSeat(s, personAt(s, picks.length), actAt(s, picks.length));
    if (state.status === "seated") sitDown(state.seat);
    finish(state);
  }
}

function startPractice() {
  if (busy) return;
  hidePlatform();
  mode = "practice";
  ride = makeRide(Math.floor(Math.random() * 2 ** 31));
  picks = [];
  drawTurn(`${ride.stops[0]}역에서 탔어요. 빈자리가 없네요.`);
}

$("go").addEventListener("click", goNext);
$("startDaily").addEventListener("click", startDaily);
$("startPractice").addEventListener("click", startPractice);
$("again").addEventListener("click", startPractice);
$("toDaily").addEventListener("click", startDaily);
$("copy").addEventListener("click", copyResult);

// 첫 화면
if (store.date === date && store.done) startDaily();
else {
  ride = makeRide(8);
  for (let s = 0; s < SEAT_COUNT; s++) paintSeat(s, personAt(s, 0), actAt(s, 0));
  $("led").textContent = "누가 먼저 내릴까요?";
  if (store.date === date && store.picks.length) $("startDaily").textContent = "오늘의 열차 이어 타기";
  showSection("intro");
}
