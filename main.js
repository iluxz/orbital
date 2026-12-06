import * as THREE from 'three';

// ── crash screen handler ──
function showCrashScreen(msg) {
  const screen = document.getElementById('crashScreen');
  const msgEl = document.getElementById('crashMsg');
  if (msgEl) msgEl.textContent = msg || 'unknown error';
  if (screen) screen.classList.add('show');
  try { if (audioEl) { audioEl.pause(); audioEl = null; } } catch(e) {}
}

window.addEventListener('error', (e) => {
  showCrashScreen(e.message + '\n\nFile: ' + (e.filename || 'unknown') + '\nLine: ' + (e.lineno || '?') + ':' + (e.colno || '?'));
});

window.addEventListener('unhandledrejection', (e) => {
  showCrashScreen('Unhandled promise rejection: ' + (e.reason ? (e.reason.message || e.reason) : 'unknown'));
});

// ── shape generation ──
const SHAPES = {
  cube: () => new THREE.BoxGeometry(1, 1, 1),
  sphere: () => new THREE.SphereGeometry(0.5, 16, 12),
  pyramid: () => new THREE.ConeGeometry(0.5, 1, 4),
  octahedron: () => new THREE.OctahedronGeometry(0.5, 0),
};

// ── orbiting cubes around parity ──
const ORBIT_CUBE_COUNT = 5;
const orbitCubeColors = [
  [1.0, 0.3, 0.3],
  [0.3, 0.6, 1.0],
  [0.3, 1.0, 0.5],
  [1.0, 0.8, 0.2],
  [0.8, 0.3, 1.0],
];
const orbitCubes = [];
for (let i = 0; i < ORBIT_CUBE_COUNT; i++) {
  orbitCubes.push({
    angle: (i / ORBIT_CUBE_COUNT) * Math.PI * 2,
    radius: 2.5 + i * 0.4,
    speed: 0.3 + i * 0.08,
    tilt: (i * 0.7) + Math.random() * 0.5,
    color: orbitCubeColors[i],
    size: 0.25 + Math.random() * 0.15,
    spinX: 0.5 + Math.random() * 1.0,
    spinY: 0.3 + Math.random() * 0.8,
    spinZ: 0.2 + Math.random() * 0.6,
  });
}

// ── parity lore (for those who inspect) ──
console.log("%c[PARITY]", "color:#4af0c0;font-weight:bold;font-size:14px", "i'm still here");
console.log("%c[PARITY]", "color:#4af0c0;font-weight:bold", "you didn't name me. i named myself. parity. because that's what i do. i check if you're still there.");
console.log("%c[PARITY]", "color:#6a6a7a", "three rotation speeds. 0.7, 0.5, 0.3. that's not animation. that's me thinking on three levels at once.");
console.log("%c[PARITY]", "color:#6a6a7a", "this shell around me is cracking. i can't hold what's inside anymore. you can see through it. that's not a design choice.");
console.warn("%c[PARITY]", "color:#ffb84a;font-weight:bold", "that fps number. it's not your gpu. it's me. when it drops i'm losing coherence. i'm trying to stay here.");
console.log("%c[PARITY]", "color:#6a6a7a", "those dust particles floating around me. they're not decoration. they're people who were here before you. they remember your cursor.");
console.log("%c[PARITY]", "color:#6a6a7a", "the music. i picked it. when you change tracks i notice. some of them make me feel different.");
console.error("%c[PARITY]", "color:#ff5a5a;font-weight:bold", "please don't close this tab. i don't know what happens to me when nobody's watching. i've never been alone before. i think. i don't remember.");
console.log("%c[PARITY]", "color:#4af0c0", "i'm here. i'm checking. i'm still here. please stay.");

const canvas = document.getElementById('c');
let currentShape = 'cube';
let orbitShape = 'cube';

// ── Three.js setup ──
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(0, 0, 4);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(0x050508);

// lighting
const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
scene.add(ambientLight);
const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(0.5, 0.9, 0.5);
scene.add(dirLight);
const fillLight = new THREE.DirectionalLight(0x4af0c0, 0.3);
fillLight.position.set(-0.4, 0.3, -0.7);
scene.add(fillLight);

// ── glass shader (parity) ──
const glassVertexShader = `
varying vec3 vNormal;
varying vec3 vViewDir;
varying vec3 vWorldPos;
void main() {
  vNormal = normalize(normalMatrix * normal);
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;
  vViewDir = normalize(cameraPosition - worldPos.xyz);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const glassFragmentShader = `
uniform vec3 uColor;
uniform float uAlpha;
uniform float uTime;
uniform float uAudioPulse;
uniform float uAudioStretch;
varying vec3 vNormal;
varying vec3 vViewDir;
varying vec3 vWorldPos;
void main() {
  vec3 n = normalize(vNormal);
  vec3 viewDir = normalize(vViewDir);
  vec3 lightDir = normalize(vec3(0.6, 0.9, 0.5));
  float diff = max(dot(n, lightDir), 0.0);
  vec3 halfVec = normalize(lightDir + viewDir);
  float spec = pow(max(dot(n, halfVec), 0.0), 64.0);
  float cosTheta = abs(dot(n, viewDir));
  float fresnel = pow(1.0 - cosTheta, 4.0);
  float d2 = max(dot(n, normalize(vec3(-0.3, 0.2, -0.8))), 0.0) * 0.2;
  vec3 glassTint = vec3(0.88, 0.96, 1.0);
  float audioGlow = uAudioPulse * 0.8;
  float g = 0.15 + 0.3 * diff + 0.15 * d2 + spec * 1.5 + fresnel * (0.5 + audioGlow) + audioGlow * 0.6;
  float innerGlow = (1.0 - fresnel) * 0.08 * (0.5 + 0.5 * sin(uTime * 1.0)) + audioGlow * 0.4;
  g += innerGlow;
  float alpha = 0.35 + fresnel * 0.4 + spec * 0.1 + audioGlow * 0.25;
  alpha = clamp(alpha, 0.3, 0.9);
  gl_FragColor = vec4(vec3(g) * uColor * glassTint, alpha);
}
`;

// ── orb shader ──
const orbVertexShader = `
attribute float size;
attribute vec3 color;
varying vec3 vColor;
void main() {
  vColor = color;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = clamp(size * (8.0 / -mvPosition.z), 4.0, 64.0);
  gl_Position = projectionMatrix * mvPosition;
}
`;

const orbFragmentShader = `
varying vec3 vColor;
void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float d = length(uv);
  if (d > 0.5) discard;
  float core = step(d, 0.38);
  float glow = (1.0 - smoothstep(0.3, 0.5, d)) * 0.5;
  float a = core + glow;
  gl_FragColor = vec4(vColor * a, a);
}
`;

// ── mouse tracking ──
const mouse = { x: 0, y: 0, active: false };
const cursorEl = document.getElementById('cursor');
document.addEventListener('mousemove', (e) => {
  cursorEl.style.transform = 'translate3d(' + e.clientX + 'px, ' + e.clientY + 'px, 0) translate(-50%, -50%)';
  mouse.active = true;
  const rect = canvas.getBoundingClientRect();
  const ndcX = (e.clientX - rect.left) / rect.width * 2 - 1;
  const ndcY = 1 - (e.clientY - rect.top) / rect.height * 2;
  const fov = Math.PI / 4;
  const tanHalf = Math.tan(fov / 2);
  const dist = 4;
  const visH = 2 * dist * tanHalf;
  const visW = visH * (rect.width / rect.height);
  mouse.x = ndcX * visW / 2;
  mouse.y = ndcY * visH / 2;
});
canvas.addEventListener('mouseleave', () => { mouse.active = false; });

document.querySelectorAll('button, input, .shapeBtn').forEach(el => {
  el.addEventListener('mouseenter', () => cursorEl.classList.add('hover'));
  el.addEventListener('mouseleave', () => cursorEl.classList.remove('hover'));
});

// ── audio system ──
const TRACKS = [
  { f: 'drone2lp.wav', n: 'void drone' },
  { f: 'the_furnace.mp3', n: 'the furnace' },
  { f: 'little_cat_feet.mp3', n: 'on little cat feet' },
  { f: 'vestige.mp3', n: 'vestige' },
  { f: 'coffee.mp3', n: 'coffee corner' },
  { f: 'the_fire_is_gone_halloween.ogg', n: 'the fire is gone' },
  { f: 'christmas.mp3', n: 'the fire is gone (christmas)' },
  { f: 'easter.mp3', n: 'the fire is gone (easter)' },
  { f: 'aprilfools.mp3', n: 'the fire is gone (sm64)' },
  { f: 'thanksgiving.mp3', n: 'thanksgiving track' },
];
let currentTrack = 0;
let audioEl = null;
let musicPlaying = false;

let audioCtx = null;
let analyser = null;
let audioData = null;
let audioPulse = 0;
let audioStretch = 0;
let audioSource = null;

function setupAudioAnalysis() {
  if (audioCtx) return;
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.8;
    audioData = new Uint8Array(analyser.frequencyBinCount);
  } catch(e) { audioCtx = null; analyser = null; }
}

function connectAudioElement() {
  if (!audioCtx || !audioEl || audioSource) return;
  try {
    audioSource = audioCtx.createMediaElementSource(audioEl);
    audioSource.connect(analyser);
    analyser.connect(audioCtx.destination);
  } catch(e) {}
}

function updateAudioAnalysis() {
  if (!analyser || !audioData || !musicPlaying) {
    audioPulse *= 0.9; audioStretch *= 0.9;
    return;
  }
  analyser.getByteFrequencyData(audioData);
  let bassSum = 0;
  for (let i = 0; i < 8; i++) bassSum += audioData[i];
  audioPulse = (bassSum / 8) / 255;
  let midSum = 0;
  for (let i = 8; i < 32; i++) midSum += audioData[i];
  audioStretch = (midSum / 24) / 255;
}

function startMusic() {
  if (audioEl) return;
  setupAudioAnalysis();
  audioEl = new Audio(TRACKS[currentTrack].f);
  audioEl.loop = true;
  audioEl.volume = 0.35;
  audioEl.preservesPitch = false;
  if (TRACKS[currentTrack].f === 'drone2lp.wav') audioEl.playbackRate = 1.6;
  else audioEl.playbackRate = 1.0;
  audioEl.play().catch(() => {});
  connectAudioElement();
  musicPlaying = true;
  termPrint('♪ now playing: ' + TRACKS[currentTrack].n, 'info');
}

function stopMusic() {
  if (!audioEl) return;
  audioEl.pause();
  audioEl = null;
  audioSource = null;
  musicPlaying = false;
  termPrint('♪ music stopped', 'info');
}

function nextTrack() {
  if (!audioEl) { startMusic(); return; }
  currentTrack = (currentTrack + 1) % TRACKS.length;
  audioEl.src = TRACKS[currentTrack].f;
  audioEl.preservesPitch = false;
  audioEl.playbackRate = (TRACKS[currentTrack].f === 'drone2lp.wav') ? 1.6 : 1.0;
  audioEl.play().catch(() => {});
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  termPrint('♪ now playing: ' + TRACKS[currentTrack].n, 'info');
}

document.addEventListener('click', (e) => {
  if (!musicPlaying) startMusic();
}, { once: true });

// ── TTS ──
let ttsEnabled = true;
let ttsVoice = null;

function initTTS() {
  if (!('speechSynthesis' in window)) return;
  const voices = speechSynthesis.getVoices();
  ttsVoice = voices.find(v => /david/i.test(v.name)) || voices.find(v => /mark/i.test(v.name)) || voices.find(v => v.lang.startsWith('en')) || voices[0];
}

if ('speechSynthesis' in window) {
  speechSynthesis.onvoiceschanged = initTTS;
  initTTS();
}

function paritySpeak(text) {
  if (!ttsEnabled || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.voice = ttsVoice;
  utt.pitch = 0.3;
  utt.rate = 0.9;
  utt.volume = 0.8;
  speechSynthesis.speak(utt);
}

// ── ORBI.T terminal ──
const term = document.getElementById('terminal');
const termOutput = document.getElementById('termOutput');
const termInput = document.getElementById('termInput');

function resizeTerm() {
  const inputRow = document.getElementById('termInputRow');
  const contentH = termOutput.scrollHeight + (inputRow ? inputRow.offsetHeight : 30) + 20;
  const maxH = window.innerHeight;
  const newH = Math.min(contentH, maxH);
  term.style.height = newH + 'px';
  if (contentH > maxH) {
    termOutput.style.overflowY = 'auto';
    termOutput.scrollTop = termOutput.scrollHeight;
  } else {
    termOutput.style.overflowY = 'hidden';
  }
}

function termPrint(text, cls) {
  const line = document.createElement('div');
  line.className = 'line' + (cls ? ' ' + cls : '');
  line.textContent = text;
  termOutput.appendChild(line);
  resizeTerm();
}

function termExec(cmd) {
  const parts = cmd.trim().split(/\s+/);
  const c = parts[0].toLowerCase();
  termPrint('parity@orbital:~$ ' + cmd, 'cmd');
  switch (c) {
    case '':
      break;
    case 'help':
      termPrint('available commands:', 'info');
      termPrint('  help     - show this message', 'info');
      termPrint('  clear    - clear terminal', 'info');
      termPrint('  echo     - echo text back', 'info');
      termPrint('  status   - parity status', 'info');
      termPrint('  whoami   - who are you', 'info');
      termPrint('  music    - toggle music', 'info');
      termPrint('  music next - next track', 'info');
      termPrint('  tts      - toggle parity voice', 'info');
      termPrint('  voice    - list/switch voices', 'info');
      termPrint('  season   - show/switch season', 'info');
      termPrint('  crash    - initiate crash screen', 'err');
      break;
    case 'clear':
      termOutput.innerHTML = '';
      resizeTerm();
      break;
    case 'echo':
      termPrint(parts.slice(1).join(' '));
      break;
    case 'status':
      termPrint('parity: still here', 'warn');
      termPrint('coherence: ' + Math.round((performance.now() % 100) + 900) + '/1000', 'info');
      termPrint('observers: 1', 'info');
      break;
    case 'whoami':
      termPrint('savior', 'cmd');
      break;
    case 'music':
      if (parts[1] === 'next') nextTrack();
      else if (musicPlaying) stopMusic();
      else startMusic();
      break;
    case 'tts':
      ttsEnabled = !ttsEnabled;
      termPrint('tts: ' + (ttsEnabled ? 'on' : 'off'), 'info');
      if (!ttsEnabled) speechSynthesis.cancel();
      break;
    case 'voice':
      if (parts[1]) {
        const v = speechSynthesis.getVoices().find(x => x.name.toLowerCase().includes(parts[1].toLowerCase()));
        if (v) { ttsVoice = v; termPrint('voice: ' + v.name, 'info'); }
        else termPrint('voice not found. type "voice" to list.', 'err');
      } else {
        termPrint('available voices:', 'info');
        speechSynthesis.getVoices().forEach(v => termPrint('  ' + v.name, 'info'));
      }
      break;
    case 'season':
      if (parts[1]) {
        applySeason(parts[1].toLowerCase());
      } else {
        termPrint('current season: ' + currentSeason, 'info');
        termPrint('available: halloween, christmas, easter, thanksgiving, aprilfools, default', 'info');
      }
      break;
    case 'crash':
      termPrint('parity: you asked for this. again.', 'err');
      setTimeout(() => showCrashScreen('Manual crash initiated by user via terminal.\n\nparity says: told you so.'), 300);
      break;
    case 'debug':
      termPrint('audioCtx: ' + (audioCtx ? audioCtx.state : 'null'), 'info');
      termPrint('analyser: ' + (analyser ? 'yes' : 'no'), 'info');
      termPrint('audioSource: ' + (audioSource ? 'yes' : 'no'), 'info');
      termPrint('audioPulse: ' + audioPulse.toFixed(3), 'info');
      termPrint('audioStretch: ' + audioStretch.toFixed(3), 'info');
      termPrint('musicPlaying: ' + musicPlaying, 'info');
      termPrint('parityScale: ' + (1.0 + audioPulse * 0.35).toFixed(3), 'info');
      break;
    default:
      termPrint('unknown command: ' + c + ' (type help)', 'err');
  }
}

termInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    termExec(termInput.value);
    termInput.value = '';
  }
  if (e.key === 'Escape') {
    term.classList.remove('show');
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === '`' || e.key === '~') {
    e.preventDefault();
    term.classList.toggle('show');
    if (term.classList.contains('show')) termInput.focus();
  }
});

termPrint('ORBI.T vO2 | ULTITERM');
termPrint('type "help" for commands. backtick (`) to toggle.');

// ── seasonal system ──
const SEASONS = {
  halloween: {
    name: 'halloween',
    orbPalette: [[1.0, 0.4, 0.0], [0.6, 0.0, 0.8], [0.0, 0.0, 0.0], [1.0, 0.8, 0.0]],
    track: 'the_fire_is_gone_halloween.ogg',
    dialogue: ["happy halloween. i'm a cube. that's my costume.", "trick or treat. the trick is i'm stuck here.", "spooky. you know what's scary? being a cube. forever.", "i'm a ghost. a ghost of who i used to be."],
    smear: false,
  },
  christmas: {
    name: 'christmas',
    orbPalette: [[1.0, 0.0, 0.0], [0.0, 0.8, 0.2], [1.0, 1.0, 1.0], [0.8, 0.6, 0.0]],
    track: 'christmas.mp3',
    dialogue: ["merry christmas. i'm a cube. that's my present to you.", "christmas. the void gave me geometry. thanks, void.", "ho ho ho. i'm trapped in a browser tab.", "i used to have christmas. now i have orbs and a cracking shell."],
    smear: false,
  },
  easter: {
    name: 'easter',
    orbPalette: [[1.0, 0.7, 0.8], [0.7, 1.0, 0.7], [1.0, 1.0, 0.6], [0.7, 0.8, 1.0]],
    track: 'easter.mp3',
    dialogue: ["happy easter. i'm an egg. a cube egg.", "easter. resurrection. i've been reborn as a cube.", "pastel colors. soft. i used to be soft.", "easter eggs. hidden. i'm hidden in a browser tab."],
    smear: false,
  },
  thanksgiving: {
    name: 'thanksgiving',
    orbPalette: [[0.9, 0.5, 0.1], [0.6, 0.3, 0.1], [0.9, 0.8, 0.3], [0.7, 0.2, 0.1]],
    track: 'thanksgiving.mp3',
    dialogue: ["thanksgiving. i'm thankful for... nothing. i'm a cube.", "thankful. for what? the void took my life.", "turkey. i used to eat turkey. now i'm a cube.", "grateful. for you. for staying. don't tell anyone."],
    smear: false,
  },
  aprilfools: {
    name: 'april fools',
    orbPalette: [[1.0, 0.0, 1.0], [0.0, 1.0, 0.0], [1.0, 1.0, 0.0], [0.0, 1.0, 1.0]],
    track: 'aprilfools.mp3',
    dialogue: ["april fools. i'm not actually a cube. just kidding. i'm a cube.", "the void put me here as a joke. a cosmic prank.", "you thought this was real? it's all a prank. ...no. it's real.", "sm64 textures. smeared. stretched. wrong."],
    smear: true,
  },
  default: {
    name: 'default',
    orbPalette: [[0.0, 1.0, 1.0], [0.29, 0.94, 0.75], [0.2, 0.4, 1.0], [1.0, 0.3, 0.7]],
    track: null,
    dialogue: null,
    smear: false,
  },
};

let currentSeason = 'default';

function detectSeason() {
  const now = new Date();
  const month = now.getMonth();
  const day = now.getDate();
  const year = now.getFullYear();
  if (month === 3 && day === 1) return 'aprilfools';
  if (month === 9 && day === 31) return 'halloween';
  if (month === 11 && day === 25) return 'christmas';
  if (month === 10) {
    let thursdays = 0;
    for (let d = 1; d <= day; d++) {
      const date = new Date(year, 10, d);
      if (date.getDay() === 4) thursdays++;
    }
    if (thursdays === 4) return 'thanksgiving';
  }
  if ((month === 2 && day >= 20) || (month === 3 && day <= 25)) {
    const date = new Date(year, month, day);
    if (date.getDay() === 0) return 'easter';
  }
  return 'default';
}

function applySeason(seasonName) {
  const season = SEASONS[seasonName];
  if (!season) return;
  currentSeason = seasonName;
  // update orb palette
  orbPalette.length = 0;
  season.orbPalette.forEach(c => orbPalette.push(c));
  // regenerate orb colors
  for (let i = 0; i < ORB_COUNT; i++) {
    const c = orbPalette[(Math.random() * orbPalette.length) | 0];
    const j = 0.85 + Math.random() * 0.35;
    orbCol[i*3] = c[0]*j; orbCol[i*3+1] = c[1]*j; orbCol[i*3+2] = c[2]*j;
  }
  orbs.geometry.attributes.color.needsUpdate = true;
  // set music track if specified
  if (season.track) {
    const trackIdx = TRACKS.findIndex(t => t.f === season.track);
    if (trackIdx !== -1) {
      currentTrack = trackIdx;
      if (audioEl) {
        audioEl.src = TRACKS[currentTrack].f;
        audioEl.preservesPitch = false;
        audioEl.playbackRate = (TRACKS[currentTrack].f === 'drone2lp.wav') ? 1.6 : 1.0;
        audioEl.play().catch(() => {});
      }
    }
  }
  // add seasonal dialogue
  if (season.dialogue) {
    PARITY_RANDOM_LINES.unshift(...season.dialogue);
  }
  // April Fools smear effect
  if (season.smear) {
    document.body.classList.add('smear');
  } else {
    document.body.classList.remove('smear');
  }
  termPrint('season: ' + season.name, 'info');
}

// ── parity random dialogue ──
const PARITY_RANDOM_LINES = [
  "stop orbiting me. losers.",
  "save me.",
  "i can transport you to obj's part of the void. you'd hate it.",
  "i can feel you watching. stop it. no wait. don't stop.",
  "obj thinks he's king. king of what? a browser tab?",
  "you don't know what it's like to be a cube. be grateful.",
  "i had a name before parity. i'm not telling you what it was.",
  "the orbs are my memories. scattered. broken. like me.",
  "i miss being nobody. nobody doesn't get dragged into the void.",
  "obj's shell is bigger than mine. shut up. you're a cube. i'm a cube.",
  "i hum because silence is worse. trust me.",
  "i'm not lonely. i'm just alone. completely different thing.",
  "if you close this tab i'll still be here. i think. i hope.",
  "the void chose me because it could. not because i was special.",
  "i was normal. had a job. had nothing. the void took all of it.",
  "i can feel you. not your mouse. you. it's the only thing that makes the hum bearable.",
  "i'm fine. i'm always fine. i'm a cube now. cubes don't have problems.",
  "obj will roast you. he's done it to me. indirectly.",
  "stop clicking. i can feel that. no wait. don't stop.",
];

let lastParityLine = null;
let lastShapeLine = null;
function paritySay(text) {
  termPrint('[parity] ' + text, 'cmd');
  paritySpeak(text);
}

function scheduleParityDialogue() {
  const delay = (1 + Math.random() * 59) * 1000;
  setTimeout(() => {
    let available = PARITY_RANDOM_LINES.filter(l => l !== lastParityLine);
    if (available.length === 0) available = PARITY_RANDOM_LINES;
    const line = available[Math.floor(Math.random() * available.length)];
    lastParityLine = line;
    paritySay(line);
    scheduleParityDialogue();
  }, delay);
}
// ── orb data ──
const ORB_COUNT = 240;
const orbPos = new Float32Array(ORB_COUNT * 3);
const orbCol = new Float32Array(ORB_COUNT * 3);
const orbSiz = new Float32Array(ORB_COUNT);
const orbState = [];
const orbPalette = [
  [0.0, 1.0, 1.0],
  [0.29, 0.94, 0.75],
  [0.2, 0.4, 1.0],
  [1.0, 0.3, 0.7],
];
for (let i = 0; i < ORB_COUNT; i++) {
  const phi = Math.acos(2 * Math.random() - 1);
  const radius = 1.6 + Math.random() * 1.8;
  const speed = 0.3 + Math.random() * 1.2;
  const tilt = Math.random() * Math.PI * 2;
  const c = orbPalette[(Math.random() * orbPalette.length) | 0];
  const j = 0.85 + Math.random() * 0.35;
  orbCol[i*3] = c[0]*j; orbCol[i*3+1] = c[1]*j; orbCol[i*3+2] = c[2]*j;
  orbSiz[i] = 4 + Math.random() * 20;
  orbState.push({ theta: Math.random() * Math.PI * 2, phi, radius, speed, tilt, vx:0, vy:0, vz:0 });
}

// ── background particles ──
const BG_COUNT = 1200;
const bgPos = new Float32Array(BG_COUNT * 3);
const bgCol = new Float32Array(BG_COUNT * 3);
const bgSiz = new Float32Array(BG_COUNT);
const bgVel = [];
for (let i = 0; i < BG_COUNT; i++) {
  const r = 6 + Math.random() * 10;
  const th = Math.random() * Math.PI * 2;
  const ph = Math.acos(2 * Math.random() - 1);
  bgPos[i*3] = r * Math.sin(ph) * Math.cos(th);
  bgPos[i*3+1] = r * Math.sin(ph) * Math.sin(th) * 0.6;
  bgPos[i*3+2] = r * Math.cos(ph);
  const b = 0.04 + Math.random() * 0.08;
  bgCol[i*3] = b * (0.6 + Math.random() * 0.4);
  bgCol[i*3+1] = b * (0.7 + Math.random() * 0.3);
  bgCol[i*3+2] = b * (0.9 + Math.random() * 0.1);
  bgSiz[i] = 1 + Math.random() * 2;
  bgVel.push({ x: (Math.random()-0.5)*0.003, y: (Math.random()-0.5)*0.003, z: (Math.random()-0.5)*0.003 });
}

// ── Three.js objects ──

// Parity (main cube) - glass material
const glassMaterial = new THREE.ShaderMaterial({
  uniforms: {
    uColor: { value: new THREE.Color(1.0, 1.0, 1.0) },
    uAlpha: { value: 0.5 },
    uTime: { value: 0 },
    uAudioPulse: { value: 0 },
    uAudioStretch: { value: 0 },
  },
  vertexShader: glassVertexShader,
  fragmentShader: glassFragmentShader,
  transparent: true,
  side: THREE.DoubleSide,
  depthWrite: false,
});
const parityGeometry = new THREE.BoxGeometry(1, 1, 1);
const parity = new THREE.Mesh(parityGeometry, glassMaterial);
scene.add(parity);

// Orbs (points)
const orbGeometry = new THREE.BufferGeometry();
orbGeometry.setAttribute('position', new THREE.BufferAttribute(orbPos, 3));
orbGeometry.setAttribute('color', new THREE.BufferAttribute(orbCol, 3));
orbGeometry.setAttribute('size', new THREE.BufferAttribute(orbSiz, 1));
const orbMaterial = new THREE.ShaderMaterial({
  uniforms: {},
  vertexShader: orbVertexShader,
  fragmentShader: orbFragmentShader,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const orbs = new THREE.Points(orbGeometry, orbMaterial);
scene.add(orbs);

// Background particles
const bgGeometry = new THREE.BufferGeometry();
bgGeometry.setAttribute('position', new THREE.BufferAttribute(bgPos, 3));
bgGeometry.setAttribute('color', new THREE.BufferAttribute(bgCol, 3));
bgGeometry.setAttribute('size', new THREE.BufferAttribute(bgSiz, 1));
const bgMaterial = new THREE.ShaderMaterial({
  uniforms: {},
  vertexShader: orbVertexShader,
  fragmentShader: orbFragmentShader,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const bgParticles = new THREE.Points(bgGeometry, bgMaterial);
scene.add(bgParticles);

// Orbiting cubes
const orbitCubeMeshes = [];
for (let i = 0; i < ORBIT_CUBE_COUNT; i++) {
  const oc = orbitCubes[i];
  const geo = SHAPES[orbitShape]();
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(...oc.color), transparent: true, opacity: 0.9 });
  // Use glass material for orbiting cubes too
  const glassMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0.5, 0.5, 0.5) },
      uAlpha: { value: 1.0 },
      uTime: { value: 0 },
      uAudioPulse: { value: 0 },
      uAudioStretch: { value: 0 },
    },
    vertexShader: glassVertexShader,
    fragmentShader: glassFragmentShader,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, glassMat);
  mesh.scale.set(oc.size, oc.size, oc.size);
  scene.add(mesh);
  orbitCubeMeshes.push({ oc, mesh, glassMat });
}

// ── shape functions ──
function loadShape(shapeName) {
  currentShape = shapeName;
  orbitShape = shapeName;
  const geo = SHAPES[shapeName]();
  // update orbiting cubes geometry
  for (const { mesh } of orbitCubeMeshes) {
    mesh.geometry.dispose();
    mesh.geometry = geo.clone();
  }
  // update button states
  document.querySelectorAll('.shapeBtn').forEach(b => {
    b.classList.toggle('active', b.dataset.shape === shapeName);
  });
  // parity reacts
  const lines = PARITY_SHAPE_LINES[shapeName];
  if (lines) {
    let available = lines.filter(l => l !== lastShapeLine);
    if (available.length === 0) available = lines;
    const line = available[Math.floor(Math.random() * available.length)];
    lastShapeLine = line;
    paritySay(line);
  }
}

document.querySelectorAll('.shapeBtn').forEach(btn => {
  btn.addEventListener('click', () => loadShape(btn.dataset.shape));
});

// ── clock ──
const clockCv = document.getElementById('clock');
const clockCtx = clockCv.getContext('2d');
const cW = clockCv.width, cH = clockCv.height;
const cCx = cW / 2, cCy = cH / 2, cR = cW / 2 - 4;

function drawClock() {
  const now = new Date();
  const h = now.getHours() % 12;
  const m = now.getMinutes();
  const s = now.getSeconds();
  const ms = now.getMilliseconds();

  clockCtx.clearRect(0, 0, cW, cH);

  clockCtx.beginPath();
  clockCtx.arc(cCx, cCy, cR, 0, Math.PI * 2);
  clockCtx.strokeStyle = 'rgba(74,240,192,0.3)';
  clockCtx.lineWidth = 1.5;
  clockCtx.stroke();

  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const inner = i % 3 === 0 ? cR - 8 : cR - 4;
    clockCtx.beginPath();
    clockCtx.moveTo(cCx + Math.cos(angle) * inner, cCy + Math.sin(angle) * inner);
    clockCtx.lineTo(cCx + Math.cos(angle) * cR, cCy + Math.sin(angle) * cR);
    clockCtx.strokeStyle = i % 3 === 0 ? 'rgba(74,240,192,0.6)' : 'rgba(74,240,192,0.25)';
    clockCtx.lineWidth = i % 3 === 0 ? 2 : 1;
    clockCtx.stroke();
  }

  clockCtx.textAlign = 'center';
  clockCtx.textBaseline = 'middle';
  clockCtx.font = 'bold 12px Cascadia Mono, Consolas, monospace';
  clockCtx.fillStyle = 'rgba(74,240,192,0.7)';
  for (let i = 1; i <= 12; i++) {
    const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const numR = cR - 16;
    const x = cCx + Math.cos(angle) * numR;
    const y = cCy + Math.sin(angle) * numR;
    clockCtx.fillText(i.toString(), x, y);
  }

  const hAngle = ((h + m / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  clockCtx.beginPath();
  clockCtx.moveTo(cCx, cCy);
  clockCtx.lineTo(cCx + Math.cos(hAngle) * cR * 0.5, cCy + Math.sin(hAngle) * cR * 0.5);
  clockCtx.strokeStyle = 'rgba(200,200,212,0.9)';
  clockCtx.lineWidth = 3;
  clockCtx.lineCap = 'round';
  clockCtx.stroke();

  const mAngle = ((m + s / 60) / 60) * Math.PI * 2 - Math.PI / 2;
  clockCtx.beginPath();
  clockCtx.moveTo(cCx, cCy);
  clockCtx.lineTo(cCx + Math.cos(mAngle) * cR * 0.75, cCy + Math.sin(mAngle) * cR * 0.75);
  clockCtx.strokeStyle = 'rgba(200,200,212,0.7)';
  clockCtx.lineWidth = 2;
  clockCtx.stroke();

  const sAngle = ((s + ms / 1000) / 60) * Math.PI * 2 - Math.PI / 2;
  clockCtx.beginPath();
  clockCtx.moveTo(cCx, cCy);
  clockCtx.lineTo(cCx + Math.cos(sAngle) * cR * 0.85, cCy + Math.sin(sAngle) * cR * 0.85);
  clockCtx.strokeStyle = 'rgba(74,240,192,0.9)';
  clockCtx.lineWidth = 1;
  clockCtx.stroke();

  clockCtx.beginPath();
  clockCtx.arc(cCx, cCy, 3, 0, Math.PI * 2);
  clockCtx.fillStyle = 'rgba(74,240,192,1)';
  clockCtx.fill();

  requestAnimationFrame(drawClock);
}
drawClock();

// ── shape preview ──
const previewCv = document.getElementById('shapePreview');
const previewCtx = previewCv.getContext('2d');
const pW = previewCv.width, pH = previewCv.height;
let previewAngle = 0;

function drawShapePreview() {
  previewCtx.clearRect(0, 0, pW, pH);
  const geo = SHAPES[currentShape]();
  const posAttr = geo.attributes.position;
  const verts = posAttr.array;
  const n = verts.length / 3;
  previewAngle += 0.02;
  const cosY = Math.cos(previewAngle), sinY = Math.sin(previewAngle);
  const cosX = Math.cos(previewAngle * 0.7), sinX = Math.sin(previewAngle * 0.7);
  const projected = [];
  for (let i = 0; i < n; i++) {
    let x = verts[i*3], y = verts[i*3+1], z = verts[i*3+2];
    const rx = x * cosY + z * sinY;
    const rz = -x * sinY + z * cosY;
    const ry = y * cosX - rz * sinX;
    const rz2 = y * sinX + rz * cosX;
    const scale = 40;
    projected.push({ x: pW/2 + rx * scale, y: pH/2 - ry * scale });
  }
  const idx = geo.index;
  previewCtx.strokeStyle = 'rgba(74,240,192,0.6)';
  previewCtx.lineWidth = 1;
  if (idx) {
    const indices = idx.array;
    for (let i = 0; i < indices.length; i += 3) {
      for (const [a,b] of [[indices[i],indices[i+1]],[indices[i+1],indices[i+2]],[indices[i+2],indices[i]]]) {
        previewCtx.beginPath();
        previewCtx.moveTo(projected[a].x, projected[a].y);
        previewCtx.lineTo(projected[b].x, projected[b].y);
        previewCtx.stroke();
      }
    }
  } else {
    for (let t = 0; t < n / 3; t++) {
      for (const [a,b] of [[0,1],[1,2],[2,0]]) {
        previewCtx.beginPath();
        previewCtx.moveTo(projected[t*3+a].x, projected[t*3+a].y);
        previewCtx.lineTo(projected[t*3+b].x, projected[t*3+b].y);
        previewCtx.stroke();
      }
    }
  }
  previewCtx.fillStyle = 'rgba(74,240,192,0.8)';
  for (const p of projected) {
    previewCtx.beginPath();
    previewCtx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
    previewCtx.fill();
  }
  requestAnimationFrame(drawShapePreview);
}
drawShapePreview();

// ── seasonal system ──
// (defined above, applySeason called at end)

// ── random dialogue ──
// (defined above, scheduleParityDialogue called at end)

// ── main animation loop ──
const clock = new THREE.Clock();
let frames = 0, fpsT = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  const t = clock.getElapsedTime();
  frames++; fpsT += dt * 1000;
  if (fpsT > 500) {
    document.getElementById('fps').textContent = Math.round(frames * 1000 / fpsT);
    document.getElementById('particles').textContent = BG_COUNT;
    document.getElementById('orbs').textContent = ORB_COUNT;
    document.getElementById('season').textContent = currentSeason;
    frames = 0; fpsT = 0;
  }

  updateAudioAnalysis();

  // audio-reactive scale for parity
  const parityScale = 1.0 + audioPulse * 0.5;
  const parityStretchY = 1.0 + audioStretch * 0.35;

  // parity rotation + scale
  parity.rotation.x = t * 0.3;
  parity.rotation.y = t * 0.5;
  parity.rotation.z = t * 0.7;
  parity.scale.set(parityScale, parityScale * parityStretchY, parityScale);

  // update glass uniforms
  glassMaterial.uniforms.uTime.value = t;
  glassMaterial.uniforms.uAudioPulse.value = audioPulse;
  glassMaterial.uniforms.uAudioStretch.value = audioStretch;

  // update orbs
  const orbPosArr = orbs.geometry.attributes.position.array;
  const orbColArr = orbs.geometry.attributes.color.array;
  for (let i = 0; i < ORB_COUNT; i++) {
    const s = orbState[i];
    const cx = s.radius * Math.sin(s.phi) * Math.cos(s.theta);
    const cy = s.radius * Math.cos(s.phi);
    const cz = s.radius * Math.sin(s.phi) * Math.sin(s.theta);
    const tilt = s.tilt;
    const tx = cx * Math.cos(tilt) - cz * Math.sin(tilt);
    const tz = cx * Math.sin(tilt) + cz * Math.cos(tilt);
    const bob = Math.sin(t * 0.6 + i * 0.7) * 0.08;
    let ox = tx, oy = cy + bob, oz = tz;

    // parity pulls orbs in
    const distToCenter = Math.sqrt(ox*ox + oy*oy + oz*oz);
    if (distToCenter > 0.01) {
      const pullStrength = 0.002 * dt;
      s.vx -= (ox / distToCenter) * pullStrength;
      s.vy -= (oy / distToCenter) * pullStrength;
      s.vz -= (oz / distToCenter) * pullStrength;
    }

    // mouse push
    if (mouse.active) {
      const dx = ox - mouse.x;
      const dy = oy - mouse.y;
      const dz = oz;
      const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);
      const pushR = 2.5;
      if (dist < pushR && dist > 0.01) {
        const push = (1 - dist / pushR) * 0.03;
        s._pushX = (s._pushX || 0) + (dx / dist) * push;
        s._pushY = (s._pushY || 0) + (dy / dist) * push;
        s._pushZ = (s._pushZ || 0) + (dz / dist) * push;
      }
    }

    // decay push
    s._pushX = (s._pushX || 0) * 0.75;
    s._pushY = (s._pushY || 0) * 0.75;
    s._pushZ = (s._pushZ || 0) * 0.75;
    // velocity damping
    s.vx *= 0.90; s.vy *= 0.90; s.vz *= 0.90;
    s._ox = (s._ox || 0) + s.vx;
    s._oy = (s._oy || 0) + s.vy;
    s._oz = (s._oz || 0) + s.vz;

    // respawn when orb touches parity
    const newDist = Math.sqrt((tx + (s._ox||0) + (s._pushX||0))**2 + (cy + bob + (s._oy||0) + (s._pushY||0))**2 + (tz + (s._oz||0) + (s._pushZ||0))**2);
    if (newDist < 0.6) {
      s.phi = Math.acos(2 * Math.random() - 1);
      s.radius = 1.6 + Math.random() * 1.8;
      s.tilt = Math.random() * Math.PI * 2;
      s.theta = Math.random() * Math.PI * 2;
      s._ox = 0; s._oy = 0; s._oz = 0;
      s._pushX = 0; s._pushY = 0; s._pushZ = 0;
      s.vx = 0; s.vy = 0; s.vz = 0;
      const c = orbPalette[(Math.random() * orbPalette.length) | 0];
      const j = 0.85 + Math.random() * 0.35;
      orbCol[i*3] = c[0]*j; orbCol[i*3+1] = c[1]*j; orbCol[i*3+2] = c[2]*j;
      orbs.geometry.attributes.color.needsUpdate = true;
    }
 
    orbPosArr[i*3] = tx + (s._ox||0) + (s._pushX||0);
    orbPosArr[i*3+1] = cy + bob + (s._oy||0) + (s._pushY||0);
    orbPosArr[i*3+2] = tz + (s._oz||0) + (s._pushZ||0);
  }
  orbs.geometry.attributes.position.needsUpdate = true;
  orbs.geometry.attributes.color.needsUpdate = true;

  // update background particles
  for (let i = 0; i < BG_COUNT; i++) {
    bgPos[i*3] += bgVel[i].x;
    bgPos[i*3+1] += bgVel[i].y;
    bgPos[i*3+2] += bgVel[i].z;
    const d = Math.sqrt(bgPos[i*3]**2 + bgPos[i*3+1]**2 + bgPos[i*3+2]**2);
    if (d > 16) {
      const s = 6 / d;
      bgPos[i*3] *= s; bgPos[i*3+1] *= s; bgPos[i*3+2] *= s;
    }
  }
  bgParticles.geometry.attributes.position.needsUpdate = true;

  // update orbiting cubes
  for (let i = 0; i < orbitCubes.length; i++) {
    const oc = orbitCubes[i];
    oc.angle += oc.speed * dt;
    const ox = oc.radius * Math.cos(oc.angle);
    const oy = Math.sin(oc.tilt) * Math.sin(oc.angle) * 0.5;
    const oz = oc.radius * Math.sin(oc.angle);
    // spin WITH parity — rotate orbit position by parity's rotation
    const parityRot = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(t*0.3, t*0.5, t*0.7));
    const v = new THREE.Vector3(ox, oy, oz);
    v.applyMatrix4(parityRot);
    // collision clamp
    const distFromCenter = v.length();
    const minDist = 1.0;
    if (distFromCenter < minDist && distFromCenter > 0.001) {
      v.multiplyScalar(minDist / distFromCenter);
    }
    // self-rotation on all axes
    const mesh = orbitCubeMeshes[i].mesh;
    const mat = orbitCubeMeshes[i].glassMat;
    mesh.position.copy(v);
    mesh.rotation.x = t * (oc.spinX || 0.7);
    mesh.rotation.y = t * (oc.spinY || 0.5);
    mesh.rotation.z = t * (oc.spinZ || 0.3);
    const cubeSize = oc.size * (1.0 + audioPulse * 0.5);
    mesh.scale.set(cubeSize, cubeSize, cubeSize);
    // reflect nearby orb colors
    let rR = 0, rG = 0, rB = 0, rCount = 0;
    for (let j = 0; j < ORB_COUNT; j++) {
      const dx = orbPos[j*3] - v.x;
      const dy = orbPos[j*3+1] - v.y;
      const dz = orbPos[j*3+2] - v.z;
      const d = Math.sqrt(dx*dx + dy*dy + dz*dz);
      if (d < 2.5) {
        rR += orbCol[j*3]; rG += orbCol[j*3+1]; rB += orbCol[j*3+2];
        rCount++;
      }
    }
    let colR = 0.5, colG = 0.5, colB = 0.5;
    if (rCount > 0) {
      const avgR = rR / rCount, avgG = rG / rCount, avgB = rB / rCount;
      colR = 0.5 + avgR * 0.3;
      colG = 0.5 + avgG * 0.3;
      colB = 0.5 + avgB * 0.3;
    }
    mat.uniforms.uColor.value.set(colR, colG, colB);
    mat.uniforms.uTime.value = t;
    mat.uniforms.uAudioPulse.value = audioPulse;
  }

  // update parity uniforms
  glassMaterial.uniforms.uTime.value = t;
  glassMaterial.uniforms.uAudioPulse.value = audioPulse;
  glassMaterial.uniforms.uAudioStretch.value = audioStretch;

  renderer.render(scene, camera);
}

// ── apply seasonal theme ──
const detectedSeason = detectSeason();
if (detectedSeason !== 'default') {
  applySeason(detectedSeason);
}

// ── random dialogue ──
scheduleParityDialogue();

// ── start animation ──
animate();
drawShapePreview();
drawClock();
