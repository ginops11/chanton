import { o as __toESM } from "../_runtime.mjs";
import { S as require_jsx_runtime, Y as require_react, b as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { l as cleanName } from "./rules-BEIi9fg1.mjs";
import { i as Users, l as Hand, o as Timer } from "../_libs/lucide-react.mjs";
import { D as unlockAudio, T as storeName, a as Shell, d as getPlayerId, f as getStoredName, i as Field, n as Banner, r as Button, s as Wordmark, u as createRoom } from "./ui-DOvE9ROd.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-DFp6hYr9.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function nickFrom(form, fallback) {
	const field = form.elements.namedItem("nickname");
	if (field instanceof HTMLInputElement) return field.value;
	return fallback;
}
function HomeScreen() {
	const navigate = useNavigate();
	const [name, setName] = (0, import_react.useState)("");
	const [code, setCode] = (0, import_react.useState)("");
	const [error, setError] = (0, import_react.useState)("");
	const [pending, setPending] = (0, import_react.useState)(null);
	const lock = (0, import_react.useRef)(false);
	(0, import_react.useEffect)(() => {
		setName((current) => current || getStoredName());
	}, []);
	async function createFrom(raw) {
		if (lock.current) return;
		unlockAudio();
		const cleaned = cleanName(raw);
		if (!cleaned) {
			setError("Escribe cómo te van a ver en la sala.");
			return;
		}
		lock.current = true;
		setPending("create");
		setError("");
		setName(cleaned);
		storeName(cleaned);
		try {
			const result = await createRoom({ data: {
				playerId: getPlayerId(),
				name: cleaned
			} });
			if (!result?.ok) {
				setError(result?.error || "No pude crear la sala. Intenta otra vez.");
				return;
			}
			await navigate({
				to: "/sala/$code",
				params: { code: result.code }
			});
			if (!window.location.pathname.toUpperCase().includes(result.code)) window.location.assign(`/sala/${result.code}`);
		} catch {
			setError("No pude crear la sala. Intenta otra vez.");
		} finally {
			lock.current = false;
			setPending(null);
		}
	}
	function typedName() {
		const field = document.getElementById("player-name");
		if (field instanceof HTMLInputElement && field.value.trim()) return field.value;
		return name;
	}
	function onCreate(event) {
		event.preventDefault();
		createFrom(nickFrom(event.currentTarget, typedName()));
	}
	function startCreate() {
		createFrom(typedName());
	}
	async function onJoin(event) {
		event.preventDefault();
		if (lock.current) return;
		unlockAudio();
		const target = event.currentTarget;
		const form = target instanceof HTMLButtonElement ? target.form : null;
		const raw = form ? nickFrom(form, name) : name;
		const cleaned = cleanName(raw);
		const next = code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
		if (!cleaned) {
			setError("Escribe cómo te van a ver en la sala.");
			return;
		}
		if (next.length !== 4) {
			setError("El código tiene 4 caracteres.");
			return;
		}
		setName(cleaned);
		storeName(cleaned);
		await navigate({
			to: "/sala/$code",
			params: { code: next }
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shell, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rise flex flex-col gap-6 pt-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-semibold tracking-widest uppercase",
				children: "Juego de palabras"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-end justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wordmark, { className: "text-6xl sm:text-7xl" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "pop grid size-24 shrink-0 rotate-[-8deg] place-items-center rounded-full border-2 border-dashed border-ink bg-amber",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Hand, {
						className: "size-10",
						"aria-hidden": true
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "max-w-sm text-xl font-semibold leading-snug",
				children: "Piensa rápido. Escribe primero. ¡Páreme la mano!"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
				className: "grid gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Step, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Timer, { className: "size-5" }),
						text: "Sale una letra. Todos escriben a la vez."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Step, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Hand, { className: "size-5" }),
						text: "El primero grita y para la ronda."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Step, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "size-5" }),
						text: "Única vale más. Repetida vale la mitad."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: onCreate,
				className: "raise space-y-4 rounded-3xl border-2 border-ink bg-cream p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						id: "player-name",
						label: "Tu nombre",
						name: "nickname",
						autoComplete: "nickname",
						enterKeyHint: "go",
						maxLength: 20,
						placeholder: "Como te dicen",
						value: name,
						onChange: (event) => setName(event.target.value)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Banner, { text: error }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						className: "w-full",
						disabled: pending !== null,
						"aria-busy": pending === "create",
						onPointerDown: (event) => {
							if (event.button !== 0) return;
							startCreate();
						},
						onClick: startCreate,
						children: pending === "create" ? "Creando sala…" : "Crear partida"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "min-w-0 flex-1",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Código",
								name: "code",
								autoCapitalize: "characters",
								autoCorrect: "off",
								spellCheck: false,
								maxLength: 4,
								placeholder: "AB3K",
								value: code,
								onChange: (event) => setCode(event.target.value.toUpperCase()),
								enterKeyHint: "go"
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ink",
							disabled: pending !== null,
							onClick: (event) => void onJoin(event),
							children: "Unirme"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-ink/70",
				children: "Hasta 30 amigos. Sin cuentas. La sala guarda la letra, el reloj y los puntos."
			})
		]
	}) });
}
function Step({ icon, text }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
		className: "flex items-center gap-3 rounded-2xl border-2 border-ink bg-cream px-3 py-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink bg-amber",
			children: icon
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-semibold",
			children: text
		})]
	});
}
var SplitComponent = HomeScreen;
//#endregion
export { SplitComponent as component };
