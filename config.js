// Configuration Firebase du projet ECVB Live Control
export const firebaseConfig = {
  apiKey: "AIzaSyAUP9sFpMB1sQ8N6EqQsADz-tZLdy6BH5M",
  authDomain: "ecvb-live-control.firebaseapp.com",
  databaseURL: "https://ecvb-live-control-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "ecvb-live-control",
  storageBucket: "ecvb-live-control.firebasestorage.app",
  messagingSenderId: "757004202709",
  appId: "1:757004202709:web:b9ed920a0359cbf7b1685c"
};

export const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";

// État initial d'un nouveau match
export function defaultState() {
  return {
    scene: "live",
    score: { a: 0, b: 0, setsA: 0, setsB: 0, set: 1, serve: "A", bestOf: 5, prev: [], over: false },
    info: {
      teamA: "ECVB Loisirs", teamB: "Adversaire", competition: "", gym: "",
      kickoff: 0, partners: [], social: "", nextMatch: ""
    },
    updatedAt: Date.now()
  };
}

// Règles du volley : 25 pts (15 au set décisif), 2 points d'écart
export function addPoint(score, team) {
  const s = JSON.parse(JSON.stringify(score));
  if (!s.prev) s.prev = [];
  if (s.over) return s;
  if (team === "A") s.a++; else s.b++;
  s.serve = team;
  const target = s.set === s.bestOf ? 15 : 25;
  const need = s.bestOf === 5 ? 3 : 2;
  if ((s.a >= target || s.b >= target) && Math.abs(s.a - s.b) >= 2) {
    if (s.a > s.b) s.setsA++; else s.setsB++;
    s.prev.push([s.a, s.b]);
    if (s.setsA === need || s.setsB === need) {
      s.over = true;
    } else {
      s.a = 0; s.b = 0; s.set++;
    }
  }
  return s;
}

export function esc(t) {
  return String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function matchIdFromHash() {
  const m = location.hash.match(/m=([A-Za-z0-9]{20,})/);
  return m ? m[1] : null;
}

export function newMatchId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const arr = new Uint32Array(24);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => chars[n % chars.length]).join("");
}

export const SCENES = [
  { id: "attente", name: "Le match va bientôt commencer", kind: "Plein écran" },
  { id: "live", name: "Match en direct", kind: "Caméra + score" },
  { id: "timeout", name: "Temps mort", kind: "Caméra + bandeau" },
  { id: "setbreak", name: "Pause entre les sets", kind: "Plein écran" },
  { id: "tech", name: "Pause technique", kind: "Plein écran" },
  { id: "merci", name: "Fin du match / Merci", kind: "Plein écran" }
];
