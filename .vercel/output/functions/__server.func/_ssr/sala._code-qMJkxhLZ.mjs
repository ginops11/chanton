import { o as __toESM } from "../_runtime.mjs";
import { S as require_jsx_runtime, Y as require_react, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as awardsFromJudge, d as judge, f as kindLabel, h as sumAwards, i as LETTERS, l as cleanName, m as rankPlayers, r as HARD_LETTERS, s as cleanCategory, t as CATALOG } from "./rules-BEIi9fg1.mjs";
import { c as Plus, d as Copy, f as Check, l as Hand, s as Share2, t as X } from "../_libs/lucide-react.mjs";
import { n as Route } from "./router-etxfaVFr.mjs";
import { C as startGame, D as unlockAudio, E as syncRoom, S as sfxWin, T as storeName, _ as saveAnswers, a as Shell, b as sfxGo, c as castVote, d as getPlayerId, f as getStoredName, g as resetTicks, h as replayGame, i as Field, l as closeRound, m as nextRound, n as Banner, o as TopBar, p as maybeTick, r as Button, t as Avatar, v as saveSettings, w as stopRound, x as sfxStop, y as setOverride } from "./ui-DOvE9ROd.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/sala._code-qMJkxhLZ.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var TIMES = [
	30,
	45,
	60,
	90,
	120
];
var MODES = [
	{
		id: "either",
		label: "Mano o reloj",
		hint: "Para el primero, o se acaba el tiempo."
	},
	{
		id: "stop",
		label: "Solo la mano",
		hint: "La ronda sigue hasta que alguien pare."
	},
	{
		id: "timer",
		label: "Solo reloj",
		hint: "Nadie puede parar. Cierra el reloj."
	}
];
function LobbyScreen({ snap, busy, banner, onSettings, onStart }) {
	const [copied, setCopied] = (0, import_react.useState)(false);
	const [custom, setCustom] = (0, import_react.useState)("");
	const host = snap.players.find((player) => player.isHost);
	const youHost = snap.youId === snap.hostId;
	const settings = snap.settings;
	const catalog = CATALOG;
	const extras = settings.categories.filter((category) => !catalog.includes(category));
	const mode = MODES.find((item) => item.id === settings.endMode) ?? MODES[0];
	const hard = HARD_LETTERS;
	const excluded = settings.excludedLetters;
	async function share() {
		const url = window.location.href;
		if (navigator.share) try {
			await navigator.share({
				title: "CHANTÓN",
				text: `Entra a mi sala ${snap.code}`,
				url
			});
			return;
		} catch {}
		try {
			await navigator.clipboard.writeText(url);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 2e3);
		} catch {
			setCopied(false);
		}
	}
	function patch(next) {
		if (!youHost || busy) return;
		onSettings({
			...settings,
			...next
		});
	}
	function toggleCategory(category) {
		const has = settings.categories.includes(category);
		if (has && settings.categories.length <= 3) return;
		const categories = has ? settings.categories.filter((item) => item !== category) : [...settings.categories, category];
		if (categories.length > 12) return;
		patch({ categories });
	}
	function addCustom() {
		const category = cleanCategory(custom);
		if (!category) return;
		setCustom("");
		if (settings.categories.some((item) => item.toLowerCase() === category.toLowerCase())) return;
		if (settings.categories.length >= 12) return;
		patch({ categories: [...settings.categories, category] });
	}
	function toggleLetter(letter) {
		if (excluded.includes(letter)) {
			patch({ excludedLetters: excluded.filter((item) => item !== letter) });
			return;
		}
		if (excluded.length >= LETTERS.length - 8) return;
		patch({ excludedLetters: [...excluded, letter] });
	}
	function toggleHard() {
		patch({ excludedLetters: hard.every((letter) => excluded.includes(letter)) ? excluded.filter((letter) => !hard.includes(letter)) : [...excluded, ...hard.filter((letter) => !excluded.includes(letter))] });
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "raise rounded-3xl border-2 border-ink bg-cream p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-semibold tracking-widest uppercase",
						children: "Código de sala"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-display text-5xl tracking-widest",
						children: snap.code
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "ink",
							className: "flex-1",
							onClick: () => void share(),
							children: [copied ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "size-5" }), copied ? "Enlace copiado" : "Copiar enlace"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							"aria-label": "Compartir invitación",
							onClick: () => void share(),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "size-5" })
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mb-2 font-display text-2xl",
					children: "En la sala"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "space-y-2",
					children: snap.players.map((player) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "raise-sm flex items-center gap-3 rounded-2xl border-2 border-ink bg-cream px-3 py-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
							name: player.name,
							color: player.color,
							host: player.isHost
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "truncate font-semibold",
								children: [player.name, player.id === snap.youId ? " (tú)" : ""]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-sm text-ink/70",
								children: [player.isHost ? "Anfitrión · " : "", player.connected ? "Conectado" : "Se desconectó"]
							})]
						})]
					}, player.id))
				}),
				snap.players.length < 2 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-ink/70",
					children: "Puedes empezar solo para probar, o esperar amigos."
				}) : null
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: `space-y-4 ${youHost ? "" : "opacity-80"}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-2xl",
						children: "La partida"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-ink/70",
						children: youHost ? "Tú armas las reglas." : `Espera a ${host?.name ?? "el anfitrión"}.`
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stepper, {
						label: "Rondas",
						value: settings.totalRounds,
						min: 1,
						max: 8,
						disabled: !youHost || busy,
						onChange: (totalRounds) => patch({ totalRounds })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-2",
						children: MODES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
							selected: settings.endMode === item.id,
							disabled: !youHost || busy,
							onClick: () => patch({
								endMode: item.id,
								seconds: item.id !== "stop" && settings.seconds === 0 ? 60 : settings.seconds
							}),
							children: item.label
						}, item.id))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm",
						children: mode.hint
					}),
					settings.endMode !== "stop" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-2",
						children: TIMES.map((seconds) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
							selected: settings.seconds === seconds,
							disabled: !youHost || busy,
							onClick: () => patch({ seconds }),
							children: seconds === 120 ? "2 min" : `${seconds}s`
						}, seconds))
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stepper, {
						label: "Única",
						value: settings.uniquePoints,
						min: 10,
						max: 200,
						step: 10,
						disabled: !youHost || busy,
						onChange: (uniquePoints) => patch({
							uniquePoints,
							sharedPoints: Math.min(settings.sharedPoints, uniquePoints)
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stepper, {
						label: "Repetida",
						value: settings.sharedPoints,
						min: 0,
						max: settings.uniquePoints,
						step: 10,
						disabled: !youHost || busy,
						onChange: (sharedPoints) => patch({ sharedPoints })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "font-display text-2xl",
							children: "Letras fuera"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-ink/70",
							children: excluded.length ? `No salen: ${excluded.join(", ")}` : "Salen todas. Toca las que quieres sacar del sorteo."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-2 flex flex-wrap gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
								selected: hard.every((letter) => excluded.includes(letter)),
								disabled: !youHost || busy,
								onClick: toggleHard,
								children: "Difíciles"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
								selected: excluded.length === 0,
								disabled: !youHost || busy,
								onClick: () => patch({ excludedLetters: [] }),
								children: "Todas"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-2 grid grid-cols-7 gap-1.5",
							children: LETTERS.map((letter) => {
								const out = excluded.includes(letter);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: !youHost || busy,
									"aria-pressed": out,
									"aria-label": out ? `Volver a usar ${letter}` : `Sacar ${letter}`,
									onClick: () => toggleLetter(letter),
									className: `press grid h-11 place-items-center rounded-xl border-2 border-ink font-display text-lg disabled:opacity-50 ${out ? "bg-ink text-cream" : "bg-cream text-ink"}`,
									children: letter
								}, letter);
							})
						})
					] })
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mb-2 font-display text-2xl",
					children: "Categorías"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap gap-2",
					children: [...catalog, ...extras].map((category) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
						selected: settings.categories.includes(category),
						disabled: !youHost || busy,
						onClick: () => toggleCategory(category),
						children: category
					}, category))
				}),
				youHost ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "mt-3 flex gap-2",
					onSubmit: (event) => {
						event.preventDefault();
						addCustom();
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: custom,
						maxLength: 22,
						placeholder: "Otra categoría",
						onChange: (event) => setCustom(event.target.value),
						className: "min-w-0 flex-1 rounded-2xl border-2 border-ink bg-cream px-4 py-3 text-lg font-semibold outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ink",
						type: "submit",
						"aria-label": "Agregar categoría",
						disabled: busy,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-5" })
					})]
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("details", {
					className: "mt-3 rounded-2xl border-2 border-ink bg-cream px-4 py-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("summary", {
						className: "cursor-pointer font-display text-lg",
						children: "Cómo se puntúa"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
						className: "mt-2 space-y-1 text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Empieza con la letra. Mayúsculas y tildes no importan. La ñ sí." }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
								"Única y válida: ",
								settings.uniquePoints,
								"."
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
								"Válida pero repetida: ",
								settings.sharedPoints,
								"."
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Vacía, inválida o con otra letra: 0." }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Los demás votan. Si hay empate, vale. El anfitrión puede decidir." })
						]
					})]
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Banner, { text: banner }),
			youHost ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "lg",
				disabled: busy || settings.categories.length < 3,
				onClick: onStart,
				children: busy ? "Abriendo ronda…" : "Comenzar partida"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "rounded-2xl border-2 border-ink bg-cream px-4 py-3 font-semibold",
				children: [
					"Esperando a que ",
					host?.name ?? "el anfitrión",
					" comience."
				]
			})
		]
	});
}
function Chip({ selected, disabled, onClick, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		disabled,
		"aria-pressed": selected,
		onClick,
		className: `press raise-sm min-h-11 rounded-full border-2 border-ink px-4 py-2 font-semibold disabled:opacity-50 ${selected ? "bg-ink text-cream" : "bg-cream text-ink"}`,
		children
	});
}
function Stepper({ label, value, min, max, step = 1, disabled, onChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-center justify-between gap-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-semibold",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "press raise-sm grid size-11 place-items-center rounded-xl border-2 border-ink bg-cream font-display text-2xl disabled:opacity-40",
					disabled: disabled || value <= min,
					onClick: () => onChange(Math.max(min, value - step)),
					"aria-label": `Bajar ${label}`,
					children: "−"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "w-12 text-center font-display text-2xl",
					children: value
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "press raise-sm grid size-11 place-items-center rounded-xl border-2 border-ink bg-cream font-display text-2xl disabled:opacity-40",
					disabled: disabled || value >= max,
					onClick: () => onChange(Math.min(max, value + step)),
					"aria-label": `Subir ${label}`,
					children: "+"
				})
			]
		})]
	});
}
function PlayScreen({ snap, drafts, locking, receivedAt, onChange, onStop }) {
	const categories = snap.settings.categories;
	const letter = snap.letter ?? "?";
	const filled = categories.filter((category) => (drafts[category] ?? "").trim().length > 0).length;
	const canStop = snap.settings.endMode !== "timer";
	const writing = snap.players.filter((player) => {
		if (!player.connected) return false;
		if (player.id === snap.youId) return filled < categories.length;
		return player.filled < categories.length;
	}).length;
	function onKeyDown(event, index) {
		if (event.key !== "Enter") return;
		event.preventDefault();
		const next = document.querySelectorAll("[data-cat-input]")[index + 1];
		if (next) next.focus();
		else event.currentTarget.blur();
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "sticky top-0 z-10 -mx-4 bg-paper/95 px-4 pt-1 pb-3 backdrop-blur-md",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-end justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm font-semibold",
						children: [
							"Ronda ",
							snap.round,
							" de ",
							snap.settings.totalRounds
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						"data-letter": letter,
						className: "pop font-display text-7xl leading-none",
						children: letter
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
						endsAt: snap.endsAt,
						serverNow: snap.serverNow,
						receivedAt
					})]
				}),
				canStop ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "lg",
					className: "mt-3",
					disabled: locking,
					onClick: onStop,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Hand, {
						className: "size-7",
						"aria-hidden": true
					}), locking ? "Parando…" : "¡PÁREME LA MANO!"]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 rounded-2xl border-2 border-ink bg-cream px-4 py-3 font-semibold",
					children: "Esta ronda la cierra el reloj."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-2 text-sm font-semibold",
					children: [
						filled,
						"/",
						categories.length,
						" tuyas",
						writing === 0 ? " · Todos llenaron" : ` · ${writing} todavía escriben`
					]
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
			className: "mt-2 mb-4 flex gap-2 overflow-x-auto pb-1",
			children: snap.players.map((player) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
				className: "flex shrink-0 items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
					name: player.name,
					color: player.color,
					host: player.isHost
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "max-w-24 truncate text-sm font-semibold",
					children: player.id === snap.youId ? filled === categories.length ? "Listo" : "Tú" : !player.connected ? "Fuera" : player.filled >= categories.length ? "Listo" : "Escribe"
				})]
			}, player.id))
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
			className: "space-y-3",
			children: categories.map((category, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "block",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "mb-1 block font-display text-lg",
					children: category
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					"data-cat-input": true,
					value: drafts[category] ?? "",
					disabled: locking,
					maxLength: 48,
					autoCapitalize: "words",
					autoComplete: "off",
					enterKeyHint: index === categories.length - 1 ? "done" : "next",
					placeholder: `${letter}…`,
					onChange: (event) => onChange(category, event.target.value),
					onKeyDown: (event) => onKeyDown(event, index),
					className: "w-full rounded-2xl border-2 border-ink bg-cream px-4 py-3 text-lg font-semibold outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal disabled:opacity-60"
				})]
			}) }, category))
		})
	] });
}
function Clock({ endsAt, serverNow, receivedAt }) {
	const [now, setNow] = (0, import_react.useState)(() => Date.now());
	(0, import_react.useEffect)(() => {
		if (!endsAt) return;
		let frame = 0;
		let last = 0;
		const loop = (time) => {
			if (time - last > 200) {
				last = time;
				setNow(Date.now());
			}
			frame = requestAnimationFrame(loop);
		};
		frame = requestAnimationFrame(loop);
		return () => cancelAnimationFrame(frame);
	}, [endsAt]);
	const remain = endsAt == null ? null : Math.max(0, endsAt - (now + (serverNow - receivedAt)));
	const sec = remain == null ? 0 : Math.ceil(remain / 1e3);
	(0, import_react.useEffect)(() => {
		if (remain == null) return;
		maybeTick(remain);
	}, [sec, remain]);
	if (remain == null) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "font-display text-xl",
		children: "Sin reloj"
	});
	const label = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		role: "timer",
		className: `font-display text-5xl leading-none ${sec <= 5 ? "text-coral" : ""}`,
		children: label
	});
}
function ResultsScreen({ snap, busy, onNext, onReplay }) {
	const finalRound = snap.phase === "final";
	const youHost = snap.youId === snap.hostId;
	const ranked = rankPlayers(snap.players);
	const roundRank = rankPlayers(snap.players.map((player) => ({
		id: player.id,
		name: player.name,
		score: sumAwards(snap.awarded, player.id)
	})));
	const leader = roundRank[0];
	const tied = roundRank.filter((player) => player.rank === 1);
	const board = judge({
		playerIds: snap.players.map((player) => player.id),
		categories: snap.settings.categories,
		letter: snap.letter ?? "A",
		answers: snap.answers,
		votes: snap.votes,
		overrides: snap.overrides,
		uniquePoints: snap.settings.uniquePoints,
		sharedPoints: snap.settings.sharedPoints
	});
	const you = ranked.find((player) => player.id === snap.youId);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			finalRound ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Confetti, {}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-sm font-semibold",
				children: [finalRound ? "Partida terminada" : `Ronda ${snap.round} de ${snap.settings.totalRounds}`, snap.letter ? ` · letra ${snap.letter}` : ""]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "pop font-display text-5xl leading-none",
				children: finalRound ? you?.rank === 1 ? "¡Te llevaste el chantón!" : "¡Se acabó!" : tied.length > 1 ? "Empate en la ronda" : `Ronda para ${leader?.name ?? ""}`
			})] }),
			finalRound && ranked.length >= 3 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Podium, {
				ranked,
				youId: snap.youId
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
				className: "space-y-2",
				children: ranked.map((player) => {
					const source = snap.players.find((item) => item.id === player.id);
					const round = sumAwards(snap.awarded, player.id);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: `flex items-center gap-3 rounded-2xl border-2 border-ink px-3 py-2 ${player.rank === 1 ? "raise bg-amber" : "raise-sm bg-cream"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "w-8 font-display text-2xl",
								children: player.rank
							}),
							source ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
								name: player.name,
								color: source.color,
								host: source.isHost
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "truncate font-semibold",
									children: player.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-sm",
									children: ["Esta ronda +", round]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-display text-2xl",
								children: player.score
							})
						]
					}, player.id);
				})
			}),
			finalRound ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2",
				children: [youHost ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "lg",
					disabled: busy,
					onClick: onReplay,
					children: busy ? "Reiniciando…" : "Volver a jugar"
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "rounded-2xl border-2 border-ink bg-cream px-4 py-3 font-semibold",
					children: "El anfitrión puede armar otra partida en esta sala."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/",
					className: "press raise flex min-h-14 w-full items-center justify-center rounded-2xl border-2 border-ink bg-ink px-4 font-display text-lg text-cream",
					children: "Nueva partida"
				})]
			}) : youHost ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "lg",
				disabled: busy,
				onClick: onNext,
				children: busy ? "Sorteando letra…" : "Siguiente ronda"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "rounded-2xl border-2 border-ink bg-cream px-4 py-3 font-semibold",
				children: "Esperando la siguiente ronda."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "font-display text-2xl",
					children: "Desglose"
				}), snap.settings.categories.map((category) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl border-2 border-ink bg-cream p-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-display text-lg",
						children: category
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "mt-1 space-y-1",
						children: snap.players.map((player) => {
							const text = snap.answers[player.id]?.[category]?.trim() ?? "";
							const cell = board[player.id]?.[category];
							const points = snap.awarded.find((row) => row.playerId === player.id && row.category === category)?.points;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "flex items-baseline justify-between gap-3 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "min-w-0 truncate",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-semibold",
											children: [player.name, ": "]
										}),
										text || "—",
										cell ? ` · ${kindLabel(cell.kind)}` : ""
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-display text-lg",
									children: points ?? cell?.points ?? 0
								})]
							}, player.id);
						})
					})]
				}, category))]
			})
		]
	});
}
function Podium({ ranked, youId }) {
	const [first, second, third] = ranked;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
		className: "grid grid-cols-3 items-end gap-2 text-center",
		children: [
			second,
			first,
			third
		].map((player) => player ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
			className: `rounded-2xl border-2 border-ink px-2 py-3 ${player.rank === 1 ? "pop raise bg-amber" : "raise-sm bg-cream"}`,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-display text-3xl",
					children: player.rank
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate font-semibold",
					children: player.name
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-display text-2xl",
					children: player.score
				}),
				player.id === youId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm",
					children: "Tú"
				}) : null
			]
		}, player.id) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {}, "empty"))
	});
}
function Confetti() {
	const bits = (0, import_react.useMemo)(() => Array.from({ length: 16 }, (_, index) => ({
		left: `${index * 6.5 % 100}%`,
		delay: `${index % 8 * 90}ms`,
		color: [
			"bg-coral",
			"bg-amber",
			"bg-teal",
			"bg-ink"
		][index % 4] ?? "bg-coral"
	})), []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"aria-hidden": true,
		className: "pointer-events-none fixed inset-0 overflow-hidden",
		children: bits.map((bit, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: `confetti-bit ${bit.color}`,
			style: {
				left: bit.left,
				animationDelay: bit.delay
			}
		}, index))
	});
}
function ReviewScreen({ snap, busy, onVote, onOverride, onClose }) {
	const youHost = snap.youId === snap.hostId;
	const board = judge({
		playerIds: snap.players.map((player) => player.id),
		categories: snap.settings.categories,
		letter: snap.letter ?? "A",
		answers: snap.answers,
		votes: snap.votes,
		overrides: snap.overrides,
		uniquePoints: snap.settings.uniquePoints,
		sharedPoints: snap.settings.sharedPoints
	});
	const awarded = awardsFromJudge(board);
	const ranked = rankPlayers(snap.players.map((player) => ({
		id: player.id,
		name: player.name,
		score: sumAwards(awarded, player.id)
	})));
	const stopper = snap.players.find((player) => player.id === snap.stoppedBy);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm font-semibold",
					children: [
						"Ronda ",
						snap.round,
						" · letra ",
						snap.letter
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-4xl leading-none",
					children: snap.stoppedBy ? `¡${stopper?.name ?? "Alguien"} paró la mano!` : "Se acabó el tiempo"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-2 text-sm",
					children: [
						"Única ",
						snap.settings.uniquePoints,
						" · repetida ",
						snap.settings.sharedPoints,
						". Si empatan los votos, vale.",
						youHost ? " Tu decisión manda." : " El anfitrión puede desempatar."
					]
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
				className: "flex gap-2 overflow-x-auto",
				children: ranked.map((player) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "raise-sm shrink-0 rounded-2xl border-2 border-ink bg-cream px-3 py-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-semibold",
						children: player.name
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-display text-2xl",
						children: player.score
					})]
				}, player.id))
			}),
			snap.settings.categories.map((category) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "raise rounded-3xl border-2 border-ink bg-cream p-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "mb-2 font-display text-2xl",
					children: category
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "space-y-3",
					children: snap.players.map((player) => {
						const text = snap.answers[player.id]?.[category]?.trim() ?? "";
						const cell = board[player.id]?.[category];
						const mine = snap.votes.find((vote) => vote.category === category && vote.targetId === player.id && vote.voterId === snap.youId);
						const override = snap.overrides.find((item) => item.category === category && item.targetId === player.id);
						const showVotes = !(player.id === snap.youId) || youHost;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "rounded-2xl border-2 border-ink/15 p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
									name: player.name,
									color: player.color,
									host: player.isHost
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "truncate text-sm font-semibold",
											children: player.name
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-lg font-semibold wrap-break-word",
											children: text || "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-sm text-ink/70",
											children: [
												cell ? kindLabel(cell.kind) : "",
												" · ",
												cell?.points ?? 0,
												" pts",
												override ? " · decisión del anfitrión" : ""
											]
										})
									]
								})]
							}), showVotes && cell && cell.kind !== "empty" && cell.kind !== "letter" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-2 flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(VoteButton, {
									label: "Vale",
									pressed: youHost ? override?.status === "valid" : mine?.vote === "up",
									tone: "up",
									disabled: busy,
									onClick: () => {
										if (youHost) onOverride(category, player.id, override?.status === "valid" ? null : "valid");
										else onVote(category, player.id, mine?.vote === "up" ? null : "up");
									}
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VoteButton, {
									label: "No vale",
									pressed: youHost ? override?.status === "invalid" : mine?.vote === "down",
									tone: "down",
									disabled: busy,
									onClick: () => {
										if (youHost) onOverride(category, player.id, override?.status === "invalid" ? null : "invalid");
										else onVote(category, player.id, mine?.vote === "down" ? null : "down");
									}
								})]
							}) : null]
						}, player.id);
					})
				})]
			}, category)),
			youHost ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "lg",
				disabled: busy,
				onClick: onClose,
				children: busy ? "Contando…" : "Cerrar y contar puntos"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "rounded-2xl border-2 border-ink bg-cream px-4 py-3 font-semibold",
				children: "El anfitrión cierra la validación cuando estén de acuerdo."
			})
		]
	});
}
function VoteButton({ label, pressed, tone, disabled, onClick }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		disabled,
		"aria-pressed": pressed,
		onClick,
		className: `press raise-sm inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-ink px-3 font-semibold disabled:opacity-50 ${pressed ? tone === "up" ? "bg-teal text-cream" : "bg-coral text-cream" : "bg-paper"}`,
		children: [tone === "up" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" }), label]
	});
}
function RoomApp({ code: rawCode }) {
	const code = rawCode.toUpperCase();
	const valid = /^[A-Z0-9]{4}$/.test(code);
	const [booted, setBooted] = (0, import_react.useState)(false);
	const [playerId, setPlayerId] = (0, import_react.useState)("");
	const [name, setName] = (0, import_react.useState)("");
	const [draftName, setDraftName] = (0, import_react.useState)("");
	const [snap, setSnap] = (0, import_react.useState)(null);
	const [receivedAt, setReceivedAt] = (0, import_react.useState)(() => Date.now());
	const [banner, setBanner] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [locking, setLocking] = (0, import_react.useState)(false);
	const [drafts, setDrafts] = (0, import_react.useState)({});
	const rev = (0, import_react.useRef)(0);
	const seq = (0, import_react.useRef)(0);
	const seqReady = (0, import_react.useRef)(false);
	const dirty = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	const draftsRef = (0, import_react.useRef)(drafts);
	const saveGen = (0, import_react.useRef)(0);
	const saveTimer = (0, import_react.useRef)(0);
	const phaseRef = (0, import_react.useRef)(null);
	const timer = (0, import_react.useRef)(0);
	draftsRef.current = drafts;
	(0, import_react.useEffect)(() => {
		setPlayerId(getPlayerId());
		const stored = getStoredName();
		setName(stored);
		setDraftName(stored);
		setBooted(true);
	}, []);
	(0, import_react.useEffect)(() => {
		rev.current = 0;
		seqReady.current = false;
		phaseRef.current = null;
		setSnap(null);
	}, [code]);
	function apply(next) {
		if (next.revision < rev.current) return;
		rev.current = next.revision;
		if (!seqReady.current) {
			seq.current = next.yourDraftSeq;
			seqReady.current = true;
		}
		setReceivedAt(Date.now());
		setSnap(next);
		if (next.phase === "playing") setDrafts((prev) => {
			const merged = {};
			const mine = next.answers[next.youId] ?? {};
			for (const category of next.settings.categories) merged[category] = dirty.current.has(category) ? prev[category] ?? "" : mine[category] ?? "";
			return merged;
		});
		else dirty.current.clear();
	}
	(0, import_react.useEffect)(() => {
		if (!snap) return;
		const prev = phaseRef.current;
		phaseRef.current = `${snap.phase}:${snap.round}`;
		if (!prev || prev === phaseRef.current) return;
		if (snap.phase === "playing") {
			resetTicks();
			sfxGo();
		} else if (snap.phase === "validating") sfxStop();
		else if (snap.phase === "results" || snap.phase === "final") sfxWin();
		const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		window.scrollTo({
			top: 0,
			behavior: reduce ? "auto" : "smooth"
		});
	}, [snap]);
	(0, import_react.useEffect)(() => {
		if (!booted || !valid || !playerId || !name) return;
		let cancel = false;
		const tick = async () => {
			try {
				const result = await syncRoom({ data: {
					code,
					playerId,
					name
				} });
				if (cancel) return;
				if (result.ok) {
					apply(result.snapshot);
					setBanner((current) => current === "Se perdió la sala un momento." ? "" : current);
				} else if (result.error !== "need-name") setBanner(result.error);
				const phase = result.ok ? result.snapshot.phase : "lobby";
				const delay = phase === "playing" || phase === "validating" ? 500 : phase === "lobby" ? 900 : 1400;
				timer.current = window.setTimeout(() => void tick(), delay);
			} catch {
				if (cancel) return;
				setBanner("Se perdió la sala un momento.");
				timer.current = window.setTimeout(() => void tick(), 1200);
			}
		};
		tick();
		return () => {
			cancel = true;
			window.clearTimeout(timer.current);
		};
	}, [
		booted,
		valid,
		playerId,
		name,
		code
	]);
	(0, import_react.useEffect)(() => {
		if (!banner) return;
		const timeout = window.setTimeout(() => setBanner(""), 3600);
		return () => window.clearTimeout(timeout);
	}, [banner]);
	(0, import_react.useEffect)(() => {
		if (snap?.phase !== "playing") setLocking(false);
	}, [snap?.phase]);
	(0, import_react.useEffect)(() => {
		if (valid) document.title = `CHANTÓN · ${code}`;
	}, [code, valid]);
	async function persist(payload) {
		if (!seqReady.current) return;
		const gen = ++saveGen.current;
		seq.current += 1;
		const sent = seq.current;
		const result = await saveAnswers({ data: {
			code,
			playerId,
			seq: sent,
			answers: payload
		} });
		if (gen !== saveGen.current) return;
		if (!result.ok) {
			setBanner(result.error);
			return;
		}
		for (const category of Object.keys(payload)) if ((draftsRef.current[category] ?? "") === (payload[category] ?? "")) dirty.current.delete(category);
		apply(result.snapshot);
	}
	function scheduleSave(next) {
		window.clearTimeout(saveTimer.current);
		saveTimer.current = window.setTimeout(() => void persist(next), 280);
	}
	async function flush() {
		window.clearTimeout(saveTimer.current);
		await persist(draftsRef.current);
	}
	function onDraft(category, value) {
		const next = {
			...draftsRef.current,
			[category]: value.slice(0, 48)
		};
		draftsRef.current = next;
		dirty.current.add(category);
		setDrafts(next);
		scheduleSave(next);
	}
	async function run(action) {
		setBusy(true);
		unlockAudio();
		try {
			const result = await action();
			if (!result.ok) setBanner(result.error);
			else apply(result.snapshot);
		} finally {
			setBusy(false);
		}
	}
	async function onStop() {
		setLocking(true);
		unlockAudio();
		await flush();
		const result = await stopRound({ data: {
			code,
			playerId
		} });
		if (!result.ok) {
			setLocking(false);
			setBanner(result.error);
			return;
		}
		apply(result.snapshot);
	}
	if (!valid) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Shell, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TopBar, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Banner, { text: "Ese código no existe. Son 4 letras o números." })] });
	if (!booted || name && !snap) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Shell, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TopBar, { code }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "font-display text-3xl",
			children: "Entrando a la sala…"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-4",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Banner, { text: banner })
		})
	] });
	if (!name) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Shell, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TopBar, { code }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		className: "raise space-y-4 rounded-3xl border-2 border-ink bg-cream p-4",
		onSubmit: (event) => {
			event.preventDefault();
			const field = event.currentTarget.elements.namedItem("nickname");
			const typed = field instanceof HTMLInputElement ? field.value : draftName;
			const cleaned = cleanName(typed);
			if (!cleaned) {
				setBanner("Escribe cómo te van a ver.");
				return;
			}
			storeName(cleaned);
			setDraftName(cleaned);
			setName(cleaned);
		},
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "font-display text-4xl leading-none",
				children: ["Sala ", code]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
				label: "Tu nombre",
				name: "nickname",
				maxLength: 20,
				value: draftName,
				onChange: (event) => setDraftName(event.target.value)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Banner, { text: banner }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				type: "submit",
				className: "w-full",
				children: "Entrar"
			})
		]
	})] });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shell, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-phase": snap?.phase ?? "loading",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TopBar, { code }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mb-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Banner, { text: banner })
			}),
			snap?.phase === "lobby" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LobbyScreen, {
				snap,
				busy,
				banner: "",
				onSettings: (settings) => void run(() => saveSettings({ data: {
					code,
					playerId,
					settings
				} })),
				onStart: () => void run(() => startGame({ data: {
					code,
					playerId
				} }))
			}) : null,
			snap?.phase === "playing" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayScreen, {
				snap,
				drafts,
				locking,
				receivedAt,
				onChange: onDraft,
				onStop: () => void onStop()
			}) : null,
			snap?.phase === "validating" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReviewScreen, {
				snap,
				busy,
				onVote: (category, targetId, vote) => void run(() => castVote({ data: {
					code,
					playerId,
					category,
					targetId,
					vote
				} })),
				onOverride: (category, targetId, status) => void run(() => setOverride({ data: {
					code,
					playerId,
					category,
					targetId,
					status
				} })),
				onClose: () => void run(() => closeRound({ data: {
					code,
					playerId
				} }))
			}) : null,
			snap && (snap.phase === "results" || snap.phase === "final") ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResultsScreen, {
				snap,
				busy,
				onNext: () => void run(() => nextRound({ data: {
					code,
					playerId
				} })),
				onReplay: () => void run(() => replayGame({ data: {
					code,
					playerId
				} }))
			}) : null
		]
	}) });
}
function SalaPage() {
	const { code } = Route.useParams();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RoomApp, { code });
}
//#endregion
export { SalaPage as component };
