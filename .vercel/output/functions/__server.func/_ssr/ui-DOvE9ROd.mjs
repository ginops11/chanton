import { o as __toESM } from "../_runtime.mjs";
import { S as require_jsx_runtime, Y as require_react, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
import { n as VolumeX, p as ArrowLeft, r as Volume2, u as Crown } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/ui-DOvE9ROd.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var createRoom = createServerFn({ method: "POST" }).validator((data) => data).handler(createSsrRpc("98c86aaeeed087c03ada4fb5a01da46a72bb3582a473ef0bf678a432d76167d9"));
var syncRoom = createServerFn({ method: "POST" }).validator((data) => data).handler(createSsrRpc("41ecb9d295db92461391c984e24e51e1245250f7968fa5cae9873a728a05baf8"));
var saveSettings = createServerFn({ method: "POST" }).validator((data) => data).handler(createSsrRpc("7883a392ab0dedee7d3295cdc714b407edf3d9f7a61bf1753a43ca217c2331a0"));
var saveAnswers = createServerFn({ method: "POST" }).validator((data) => data).handler(createSsrRpc("c004b72d71956fc84233a09f081aca9ee51168bd9e9f71a8e8ce0c5f5350130a"));
var stopRound = createServerFn({ method: "POST" }).validator((data) => data).handler(createSsrRpc("ca837567bc531a86f5514da1ad9a24ddce86905ef15f6d2c622710879ac9256b"));
var castVote = createServerFn({ method: "POST" }).validator((data) => data).handler(createSsrRpc("88ad736856ff141340e83bbbe379ae25d0e920b23a86b8b673b55b1db0b09401"));
var setOverride = createServerFn({ method: "POST" }).validator((data) => data).handler(createSsrRpc("9c6107b16aa92a71aff427c16d55dc7b62b4ef9c401dcaab74aecca5618dd9e1"));
var closeRound = createServerFn({ method: "POST" }).validator((data) => data).handler(createSsrRpc("b2c048c9799561630a86126e0945a259ce7829f127e8b87d8f279c690a968ecb"));
var startGame = createServerFn({ method: "POST" }).validator((data) => data).handler(createSsrRpc("a3b039e599b68e411fdca1fbe510c16f43f3bd17b4bb8fb0d1eaf1f9852a03e3"));
var nextRound = createServerFn({ method: "POST" }).validator((data) => data).handler(createSsrRpc("7d0ad78dd585f29435c299904701c6c838b407dbc735e415c46ffe3901ab83d9"));
var replayGame = createServerFn({ method: "POST" }).validator((data) => data).handler(createSsrRpc("c192c10d045dd7a905a23e58f18cdd2fa0b980dc6a857f958796b87b87126dca"));
var ctx = null;
var muted = false;
var lastTick = -1;
var listeners = /* @__PURE__ */ new Set();
function readStoredMute() {
	try {
		return localStorage.getItem("chanton-sound") === "off";
	} catch {
		return false;
	}
}
muted = readStoredMute();
function isMuted() {
	return muted;
}
function subscribeMute(fn) {
	listeners.add(fn);
	return () => listeners.delete(fn);
}
function setMuted(next) {
	muted = next;
	try {
		localStorage.setItem("chanton-sound", next ? "off" : "on");
	} catch {}
	for (const fn of listeners) fn();
}
function toggleMuted() {
	setMuted(!muted);
}
/** Call inside the first pointer/key gesture so iOS actually makes sound. */
function unlockAudio() {
	const AudioCtx = window.AudioContext;
	if (!AudioCtx) return;
	if (!ctx) ctx = new AudioCtx();
	if (ctx.state === "suspended") ctx.resume();
}
function resetTicks() {
	lastTick = -1;
}
function tone(freq, dur, type, gain, when = 0) {
	if (!ctx || muted || ctx.state !== "running") return;
	const start = ctx.currentTime + when;
	const osc = ctx.createOscillator();
	const amp = ctx.createGain();
	osc.type = type;
	osc.frequency.setValueAtTime(freq, start);
	amp.gain.setValueAtTime(gain, start);
	amp.gain.exponentialRampToValueAtTime(1e-4, start + dur);
	osc.connect(amp);
	amp.connect(ctx.destination);
	osc.start(start);
	osc.stop(start + dur + .02);
}
function sfxGo() {
	tone(392, .08, "square", .04, 0);
	tone(523, .1, "square", .04, .09);
}
function sfxStop() {
	tone(196, .12, "sawtooth", .05, 0);
	tone(110, .22, "square", .05, .1);
}
function sfxWin() {
	tone(523, .1, "triangle", .05, 0);
	tone(659, .1, "triangle", .05, .1);
	tone(784, .18, "triangle", .05, .2);
}
function maybeTick(remainingMs) {
	const sec = Math.ceil(remainingMs / 1e3);
	if (sec === lastTick) return;
	lastTick = sec;
	if (sec > 0 && sec <= 5) tone(720, .06, "square", .04);
}
var ID_KEY = "chanton-player";
var NAME_KEY = "chanton-name";
var memory = /* @__PURE__ */ new Map();
function readStored(key) {
	try {
		return localStorage.getItem(key);
	} catch {
		return memory.get(key) ?? null;
	}
}
function writeStored(key, value) {
	memory.set(key, value);
	try {
		localStorage.setItem(key, value);
	} catch {}
}
function getPlayerId() {
	const existing = readStored(ID_KEY);
	if (existing && /^p_[a-z0-9]{12}$/.test(existing)) return existing;
	const bytes = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(12));
	const id = `p_${Array.from(bytes, (byte) => (byte % 36).toString(36)).join("")}`;
	writeStored(ID_KEY, id);
	return id;
}
function getStoredName() {
	return readStored(NAME_KEY) ?? "";
}
function storeName(name) {
	writeStored(NAME_KEY, name);
}
var CHIPS = [
	"bg-coral text-cream",
	"bg-teal text-cream",
	"bg-amber text-ink",
	"bg-ink text-cream",
	"bg-cream text-coral",
	"bg-cream text-teal",
	"bg-amber text-coral",
	"bg-ink text-amber"
];
function chipClass(index) {
	return CHIPS[(index % CHIPS.length + CHIPS.length) % CHIPS.length] ?? CHIPS[0];
}
function initial(name) {
	const char = name.trim().charAt(0);
	return char ? char.toLocaleUpperCase("es") : "?";
}
function Shell({ children }) {
	(0, import_react.useEffect)(() => {
		const onGesture = () => unlockAudio();
		const onVisible = () => {
			if (document.visibilityState === "visible") unlockAudio();
		};
		window.addEventListener("pointerdown", onGesture);
		document.addEventListener("visibilitychange", onVisible);
		return () => {
			window.removeEventListener("pointerdown", onGesture);
			document.removeEventListener("visibilitychange", onVisible);
		};
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "relative min-h-dvh overflow-x-hidden bg-paper text-ink",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "relative mx-auto w-full max-w-xl px-4 py-5 pb-28",
			children
		})
	});
}
function Wordmark({ className = "" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: `font-display leading-none ${className}`,
		children: ["CHANT", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-coral",
			children: "ÓN"
		})]
	});
}
function useSound() {
	const [muted, setMutedState] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		setMutedState(isMuted());
		return subscribeMute(() => setMutedState(isMuted()));
	}, []);
	return [muted, () => {
		unlockAudio();
		toggleMuted();
	}];
}
function TopBar({ code }) {
	const [muted, toggle] = useSound();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mb-4 flex items-center justify-between gap-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
			to: "/",
			className: "inline-flex items-center gap-2 rounded-xl",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
				className: "size-5",
				"aria-hidden": true
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wordmark, { className: "text-2xl" })]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2",
			children: [code ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "raise-sm rounded-xl border-2 border-ink bg-cream px-3 py-1 font-display tracking-widest",
				children: code
			}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "press raise-sm grid size-11 place-items-center rounded-xl border-2 border-ink bg-cream",
				"aria-label": muted ? "Activar sonido" : "Silenciar",
				"aria-pressed": !muted,
				onClick: toggle,
				children: muted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VolumeX, { className: "size-5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Volume2, { className: "size-5" })
			})]
		})]
	});
}
var VARIANTS = {
	primary: "bg-coral text-cream",
	ink: "bg-ink text-cream",
	ghost: "bg-cream text-ink",
	amber: "bg-amber text-ink"
};
function Button({ variant = "primary", size = "md", className = "", type = "button", ...props }) {
	const sizing = size === "lg" ? "w-full px-4 py-4 text-2xl" : "px-4 py-3 text-lg";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type,
		className: `press raise inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-ink text-center font-display leading-tight disabled:opacity-50 ${VARIANTS[variant]} ${sizing} ${className}`,
		...props
	});
}
function Banner({ text }) {
	if (!text) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		role: "alert",
		className: "rounded-2xl border-2 border-ink bg-amber px-4 py-3 font-semibold",
		children: text
	});
}
function Avatar({ name, color, host = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: "relative shrink-0",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: `grid size-11 place-items-center rounded-full border-2 border-ink font-display text-lg ${chipClass(color)}`,
			children: initial(name)
		}), host ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crown, {
			className: "absolute -top-1 -right-1 size-4 fill-amber text-ink",
			"aria-label": "Anfitrión"
		}) : null]
	});
}
function Field({ label, ...props }) {
	const id = props.id ?? props.name;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "block",
		htmlFor: id,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "mb-1 block text-sm font-semibold",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			id,
			className: "w-full rounded-2xl border-2 border-ink bg-cream px-4 py-3 text-lg font-semibold outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal",
			...props
		})]
	});
}
//#endregion
export { startGame as C, unlockAudio as D, syncRoom as E, sfxWin as S, storeName as T, saveAnswers as _, Shell as a, sfxGo as b, castVote as c, getPlayerId as d, getStoredName as f, resetTicks as g, replayGame as h, Field as i, closeRound as l, nextRound as m, Banner as n, TopBar as o, maybeTick as p, Button as r, Wordmark as s, Avatar as t, createRoom as u, saveSettings as v, stopRound as w, sfxStop as x, setOverride as y };
