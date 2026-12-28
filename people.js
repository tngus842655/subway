// 승객, 의자, 손잡이 그림. 전부 코드로 그린다.
// 나중에 그림 파일로 바꾸려면 drawSeat과 drawStrap만 고치면 된다.

const SKIN = ["#f6d3b8", "#eec19f", "#dca57f"];
const HAIR = ["#1f1a18", "#3a2a22", "#5c4030", "#8d8a86"];
const PANTS = ["#2a2f38", "#4a5a74", "#6b6459", "#1f1f22"];
const CLOTHES = {
  varsity: ["#1f3a6e", "#7a1f2b", "#1f5a3c", "#3a3a3f"],
  suit: ["#2b313b", "#39424e", "#4a3f3a", "#20283a"],
  suitcase: ["#e5734f", "#4fa3a5", "#a8483f", "#8c6bb1"],
  hiker: ["#d6337a", "#e2582a", "#2a7fd0", "#5a9e2f"],
  fan: ["#9a7bd8", "#f08bb0", "#5fb8c9", "#3c3c44"],
  check: ["#b8433a", "#3d6b9c", "#4c7a4f", "#7a5a8c"],
  hoodie: ["#8b949b", "#3f4a52", "#a9b694", "#c98f6b"],
  knit: ["#c8553d", "#3c6e71", "#8f5a78", "#5b5f97"],
  puffer: ["#2d2f33", "#d9d4c7", "#35507a", "#7b8f5a"],
  uniform: ["#24304f", "#4b4f57", "#5a2f3a", "#2f4a43"],
  me: ["#f5b81c"],
};
const TORSO = "M25,58 Q40,51 55,58 Q62,62 62,74 L59,114 L21,114 L18,74 Q18,62 25,58 Z";

const rect = (x, y, w, h, fill, r = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
const circle = (x, y, r, fill, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const line = (d, color, width, more = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;

// 행동마다 달라지는 자세. arms는 [팔 모양, 손 위치], head는 [기울기, 내려간 정도], eyes는 [모양, 가로, 세로]
const REST_ARMS = [["M23,66 Q13,88 28,106", 31, 108], ["M57,66 Q67,88 52,106", 49, 108]];
const POSES = {
  sleep:   { head: [17, 5], eyes: ["closed", 0, 1] },
  music:   { head: [-4, 0], eyes: ["closed", 0, 0] },
  text:    { head: [0, 3], eyes: ["down", 0, 3], arms: [["M23,66 Q12,92 33,99", 34, 99], ["M57,66 Q68,92 47,99", 46, 99]] },
  video:   { head: [0, 3], eyes: ["down", 0, 3], arms: [["M23,66 Q10,88 26,94", 27, 94], ["M57,66 Q70,88 54,94", 53, 94]] },
  book:    { head: [0, 3], eyes: ["down", 0, 3], arms: [["M23,66 Q10,92 22,99", 23, 99], ["M57,66 Q70,92 58,99", 57, 99]] },
  bag:     { head: [0, 0], eyes: ["open", 0, 0], arms: [["M23,66 Q8,98 40,101", 44, 101], ["M57,66 Q72,104 40,109", 36, 109]] },
  station: { head: [-7, -2], eyes: ["open", -1, -5] },
  map:     { head: [9, -1], eyes: ["open", 5, -4], arms: [REST_ARMS[0], ["M57,68 Q76,72 71,44", 71, 41]] },
  clock:   { head: [0, 2], eyes: ["down", -2, 2], arms: [["M23,66 Q8,96 38,88", 43, 87], REST_ARMS[1]] },
  pocket:  { head: [4, 1], eyes: ["down", 4, 2], arms: [REST_ARMS[0], ["M57,66 Q74,88 65,110", 64, 112]] },
  edge:    { head: [0, 0], eyes: ["open", 0, 0], arms: [["M23,66 Q8,94 24,115", 24, 118], ["M57,66 Q72,94 56,115", 56, 118]] },
  wake:    { head: [0, -2], eyes: ["wide", 0, -1] },
  me:      { head: [0, 0], eyes: ["happy", 0, 0] },
};

function drawFace([shape, dx, dy], tone) {
  const ink = "#2a211c";
  const [lx, rx, y] = [34 + dx, 46 + dx, 38 + dy];
  const curve = (x, bend) => line(`M${x - 3},${y} Q${x},${y + bend} ${x + 3},${y}`, ink, 1.6);
  let eyes;
  if (shape === "closed") eyes = curve(lx, 2.6) + curve(rx, 2.6);
  else if (shape === "happy") eyes = curve(lx, -3.4) + curve(rx, -3.4);
  else if (shape === "down") eyes = line(`M${lx - 2.6},${y} h5.2 M${rx - 2.6},${y} h5.2`, ink, 1.8);
  else if (shape === "wide") eyes = [lx, rx].map((x) => circle(x, y, 4, "#fff") + circle(x, y, 1.8, ink)).join("");
  else eyes = circle(lx, y, 2, ink) + circle(rx, y, 2, ink);
  const mx = 40 + dx * 0.8, my = 45.5 + dy * 0.7;
  const mouth = shape === "wide" ? circle(mx, my + 0.5, 2, "#8c4a3d")
    : shape === "happy" ? line(`M${mx - 4},${my - 1} Q${mx},${my + 4} ${mx + 4},${my - 1}`, "#8c4a3d", 1.6)
    : line(`M${mx - 2},${my} h4`, "#a8604f", 1.4);
  return eyes + mouth + (tone === "me" ? circle(29, 43, 2.4, "#f0a08a") + circle(51, 43, 2.4, "#f0a08a") : "");
}

// 머리 모양은 뒤쪽(몸 뒤)과 앞쪽(얼굴 위)으로 나눠 그린다
const HAIR_BACK = [
  () => "",
  (c) => `<path d="M23,36 Q23,18 40,18 Q57,18 57,36 L58,53 Q40,58 22,53 Z" fill="${c}"/>`,
  (c) => `<path d="M23,36 Q23,18 40,18 Q57,18 57,36 L61,80 Q40,86 19,80 Z" fill="${c}"/>`,
  (c) => circle(40, 15, 7, c),
  (c) => [[26, 28], [30, 21], [40, 18], [50, 21], [54, 28], [25, 37], [55, 37]].map(([x, y]) => circle(x, y, 6.5, c)).join(""),
];
const HAIR_FRONT = [
  (c) => `<path d="M24,35 Q22,19 40,19 Q58,19 56,35 Q52,26 44,27 Q32,28 24,35 Z" fill="${c}"/>`,
  (c) => `<path d="M24,37 Q22,19 40,19 Q58,19 56,37 Q54,30 40,30 Q26,30 24,37 Z" fill="${c}"/>`,
  (c) => `<path d="M24,38 Q22,19 40,19 Q58,19 56,38 Q52,28 40,23 Q28,28 24,38 Z" fill="${c}"/>`,
  (c) => `<path d="M24,34 Q23,19 40,19 Q57,19 56,34 Q48,24 40,24 Q32,24 24,34 Z" fill="${c}"/>`,
  (c) => `<path d="M25,34 Q25,20 40,20 Q55,20 55,34 Q48,27 40,28 Q32,27 25,34 Z" fill="${c}"/>`,
];

// 옷마다 다른 부분: 몸통 위 무늬, 소매 색, 머리에 쓴 것, 옆에 둔 물건
function drawOutfit(type, color) {
  const white = "#f7f5ef";
  switch (type) {
    case "varsity":
      return { sleeve: "#efe9dc", body: line("M40,57 V120", white, 1.6) + rect(20, 116, 40, 6, white, 2) + circle(50, 76, 5, white) + circle(50, 76, 2.4, color) + line("M31,57 Q40,64 49,57", white, 2.4) };
    case "suit":
      return { body: `<path d="M31,56 L40,88 L49,56 Z" fill="${white}"/><path d="M38,60 h4 l2,20 l-4,6 l-4,-6 Z" fill="#a33a3a"/>` + line("M31,56 L40,90 L49,56", "#00000055", 1.6) };
    case "suitcase":
      return { body: line("M32,57 Q40,65 48,57", "#ffffff88", 2.4),
        side: line("M67,124 V108 h7 V124", "#8a9296", 2) + rect(63, 122, 15, 37, "#f0eee6", 3) + line("M67,128 V153 M70.5,128 V153 M74,128 V153", "#c3c2b8", 1.4) + circle(66, 161, 2.4, "#33383b") + circle(75, 161, 2.4, "#33383b") };
    case "hiker":
      return { body: line("M40,57 V121", "#1d1f22", 1.8) + line("M20,84 H60", "#ffffffaa", 3),
        hat: `<path d="M24,29 Q25,13 40,13 Q55,13 56,29 Z" fill="#4c5a3a"/><path d="M17,31 Q40,20 63,31 Q40,28 17,31 Z" fill="#3b472c" stroke="#3b472c" stroke-width="3" stroke-linejoin="round"/>`,
        side: line("M9,96 V163", "#d5dadb", 2.6) + line("M9,92 V102", "#22262a", 5) };
    case "fan":
      return { body: line("M32,57 Q40,65 48,57", "#ffffff88", 2.4) + `<path d="M40,96 l-6,-6 a4,4 0 0 1 6,-5 a4,4 0 0 1 6,5 Z" fill="#fff"/>`,
        side: rect(64, 54, 4, 40, "#f7f5ef", 2) + circle(66, 48, 10.5, "#ffe9f4", `opacity=".55"`) + circle(66, 48, 7.5, "#ff7fb6") + circle(64, 46, 2.2, "#fff") };
    case "check":
      return { body: line("M28,58 V121 M52,58 V121 M20,74 H60 M21,90 H59 M25,106 H55", "#ffffff66", 3.4) + line("M36,58 V121 M44,58 V121", "#00000033", 1.6) + `<path d="M31,55 L40,66 L49,55 Z" fill="${white}"/>`,
        glasses: true };
    case "hoodie":
      return { behind: `<path d="M21,60 Q22,44 40,44 Q58,44 59,60 Q40,70 21,60 Z" fill="${color}"/>` + `<path d="M25,60 Q27,49 40,49 Q53,49 55,60 Z" fill="#00000033"/>`,
        body: line("M36,62 V76 M44,62 V76", white, 1.8) + `<path d="M28,100 h24 l4,18 h-32 Z" fill="#00000022"/>` };
    case "knit":
      return { body: line("M20,72 H60 M20,84 H60 M22,96 H58 M25,108 H55", "#f7f5efcc", 4) + rect(33, 49, 14, 10, color, 4) };
    case "puffer":
      return { body: line("M20,72 Q40,77 60,72 M20,87 Q40,92 60,87 M20,102 Q40,107 60,102", "#00000033", 2) + line("M40,57 V121", "#00000044", 1.6) + rect(30, 49, 20, 11, color, 5) + line("M31,55 Q40,58 49,55", "#00000033", 1.6), puffy: true };
    case "uniform":
      return { body: `<path d="M31,56 L40,82 L49,56 Z" fill="${white}"/><path d="M34,60 L46,60 L43,64 L46,69 L34,69 L37,64 Z" fill="#b23b4a"/>` + rect(48, 78, 7, 7, "#e8d28a", 1.5) };
    default:
      return { behind: `<path d="M21,60 Q22,44 40,44 Q58,44 59,60 Q40,70 21,60 Z" fill="${color}"/>`, body: line("M36,62 V76 M44,62 V76", "#fff8e0", 1.8) + `<path d="M28,100 h24 l4,18 h-32 Z" fill="#00000018"/>` };
  }
}

// 행동마다 들고 있는 물건과 머리 위 표시
function drawProp(act, type) {
  switch (act) {
    case "text": return rect(34, 78, 12, 20, "#1b1f23", 2.4) + rect(35.4, 80, 9.2, 15.5, "#9fd8f2", 1);
    case "video": return rect(27, 82, 26, 15, "#1b1f23", 2.4) + rect(29, 83.8, 22, 11.4, "#f3cf6a", 1) + `<path d="M37.5,86 l6,3.5 l-6,3.5 Z" fill="#1b1f23"/>`;
    case "book": return `<path d="M22,84 Q32,80 40,85 Q48,80 58,84 V103 Q48,99 40,104 Q32,99 22,103 Z" fill="#fbf8ef"/>` + line("M40,85 V104", "#b9b2a0", 1.4) + `<path d="M22,103 Q32,99 40,104 Q48,99 58,103 V106 Q48,102 40,107 Q32,102 22,106 Z" fill="#4a7a5e"/>`;
    case "bag": return rect(19, 88, 42, 34, "#8a5a34", 6) + line("M31,88 Q31,78 40,78 Q49,78 49,88", "#6d4526", 3.4) + rect(35, 112, 10, 6, "#e8d28a", 1.5);
    case "pocket": return rect(59, 101, 9, 16, "#1b1f23", 2, `transform="rotate(12 63 109)"`) + rect(60.4, 102.6, 6.2, 8, "#9fd8f2", 1, `transform="rotate(12 63 109)"`);
    default: return "";
  }
}
function drawSign(act) {
  const mark = "#ffd75e";
  switch (act) {
    case "sleep": return line("M57,22 h7 l-7,8 h7", "#cfe6ff", 2.4) + line("M67,9 h5 l-5,6 h5", "#cfe6ff", 2);
    case "music": return line("M64,24 V12 l8,-2 V21", mark, 2.2) + circle(62, 24, 2.8, mark) + circle(70, 21, 2.8, mark);
    case "wake": return line("M40,2 V9", mark, 3.4) + line("M27,5 l3,6 M53,5 l-3,6", mark, 2.8);
    case "edge": return line("M10,60 l-5,-4 M9,70 h-6 M70,60 l5,-4 M71,70 h6", mark, 2.4);
    case "station": return line("M34,11 l6,-6 l6,6", mark, 3);
    default: return "";
  }
}

function drawFigure(person, act) {
  const { type, look } = person;
  const pose = POSES[act] || POSES.me;
  const colors = CLOTHES[type];
  const color = colors[look.color % colors.length];
  const young = ["varsity", "uniform", "fan", "check"].includes(type);
  const skin = SKIN[look.skin], hair = HAIR[young ? look.hairColor % 3 : look.hairColor], pants = PANTS[look.pants];
  const outfit = drawOutfit(type, color);
  const sleeve = outfit.sleeve || color;
  const arms = pose.arms || REST_ARMS;
  const armWidth = outfit.puffy ? 14 : 11;
  const [tilt, drop] = pose.head;
  const headMove = `transform="translate(0 ${drop}) rotate(${tilt} 40 54)"`;

  const shoe = type === "suit" || type === "uniform" ? "#17181a" : "#f2f0ea";
  // 앉은 다리: 허벅지는 앞으로 나와 짧고 굵게, 그 아래로 정강이만 보인다
  const legs = [[33, 25, 24], [47, 55, 56]].map(([hip, knee, foot]) =>
    line(`M${knee},124 L${foot},154`, pants, 13) + line(`M${knee},126 L${foot},154`, "#00000030", 13)
    + rect(foot - 9, 151, 18, 12, shoe, 6) + rect(foot - 9, 159, 18, 4, "#00000040", 2)
    + line(`M${hip},112 L${knee},121`, pants, 20) + `<ellipse cx="${knee}" cy="119" rx="7" ry="5" fill="#ffffff1f"/>`).join("");
  const headphones = act === "music" ? line("M23,38 Q22,15 40,15 Q58,15 57,38", "#e9ecee", 3.4) + rect(19, 33, 7, 13, "#d2493f", 3.5) + rect(54, 33, 7, 13, "#d2493f", 3.5) : "";
  const earbud = act === "video" ? circle(25.5, 42, 2.2, "#fff") + circle(54.5, 42, 2.2, "#fff") : "";
  const glasses = outfit.glasses ? [34, 46].map((x) => circle(x + pose.eyes[1], 38 + pose.eyes[2], 5, "none", `stroke="#22262a" stroke-width="1.5"`)).join("") + line(`M${39 + pose.eyes[1]},${38 + pose.eyes[2]} h2`, "#22262a", 1.5) : "";

  return `<g class="figure${act === "edge" ? " lean" : ""}">
    ${outfit.side || ""}
    <g ${headMove}>${HAIR_BACK[look.hair](hair)}</g>
    ${outfit.behind || ""}
    ${rect(35, 48, 10, 12, skin)}
    <path d="${TORSO}" fill="${color}"/>
    ${outfit.body || ""}
    ${legs}
    <g ${headMove}>
      ${circle(24.5, 40, 3, skin)}${circle(55.5, 40, 3, skin)}
      <path d="M25,34 Q25,20 40,20 Q55,20 55,34 V42 Q53,54 40,55 Q27,54 25,42 Z" fill="${skin}"/>
      ${drawFace(pose.eyes, type)}${glasses}
      ${HAIR_FRONT[look.hair](hair)}${outfit.hat || ""}${headphones}${earbud}
    </g>
    ${act === "bag" ? drawProp(act) : ""}
    ${arms.map(([d]) => line(d, "#00000022", armWidth + 2) + line(d, sleeve, armWidth)).join("")}
    ${arms.map(([, x, y]) => circle(x, y, 5, skin)).join("")}
    ${act === "clock" ? line("M36,84 L35,92", "#22262a", 3.4) + circle(35.5, 88, 3.6, "#f7f5ef", `stroke="#22262a" stroke-width="1.6"`) : ""}
    ${act === "map" ? line("M71,40 V31", skin, 3.6) : ""}
    ${act === "bag" ? "" : drawProp(act)}
    ${drawSign(act)}
  </g>`;
}

// 의자 한 칸. 옆 칸과 이어 붙으면 긴 의자가 된다.
const BENCH = rect(4, 62, 72, 42, "#3566a8") + rect(4, 62, 72, 5, "#6d97cd") + rect(4, 98, 72, 5, "#28508a")
  + rect(4, 103, 72, 18, "#5e91d3") + rect(4, 119, 72, 11, "#3f72b5") + rect(4, 129, 72, 3, "#28508a")
  + rect(4, 132, 72, 15, "#6f7b7f") + line("M5,67 V130", "#28508a", 1.4);

function drawSeat(person, act) {
  return `<svg viewBox="5 0 70 168" aria-hidden="true" focusable="false">${BENCH}${person ? drawFigure(person, act) : ""}</svg>`;
}

// 손잡이. 내가 서 있는 자리에는 손이 걸린다.
function drawStrap() {
  return `<svg viewBox="0 0 80 80" aria-hidden="true" focusable="false">
    ${rect(-0.5, 5, 81, 6, "#dfe5e6")}${rect(-0.5, 9, 81, 2, "#a9b4b7")}
    <g class="swing">
      ${rect(36, 3, 8, 10, "#6b777b", 2)}${rect(37.5, 10, 5, 28, "#c7cfd1")}
      ${circle(40, 51, 13, "none", `stroke="#fdfdf8" stroke-width="5"`)}${circle(40, 51, 16, "none", `stroke="#00000026" stroke-width="1"`)}
      <g class="hand">
        ${rect(30, 70, 20, 14, "#f5b81c", 3)}${rect(30, 70, 20, 4, "#d99a06", 2)}
        ${rect(29, 56, 22, 17, "#f0c4a2", 7)}${line("M34.5,58 V65 M40,58 V65 M45.5,58 V65", "#d29f79", 1.4)}
      </g>
    </g>
  </svg>`;
}
