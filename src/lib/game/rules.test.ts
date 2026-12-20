import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canon, cleanExcluded, fold, judge, pickLetter, rankPlayers, startsWithLetter } from "./rules.ts";

describe("fold and letter rules", () => {
  it("strips accents but keeps ñ", () => {
    assert.equal(fold("  Ávila  "), "avila");
    assert.equal(fold("Ñoño"), "ñoño");
    assert.equal(canon("¡Ñandú!"), "ñandu");
    assert.equal(startsWithLetter("Árbol", "A"), true);
    assert.equal(startsWithLetter("¡Hola!", "H"), true);
    assert.equal(startsWithLetter("Ñandú", "Ñ"), true);
    assert.equal(startsWithLetter("Ñandú", "N"), false);
    assert.equal(startsWithLetter("Nube", "Ñ"), false);
    assert.equal(startsWithLetter("   ", "A"), false);
  });

  it("treats accent variants as the same word", () => {
    const board = judge({
      playerIds: ["a", "b", "c"],
      categories: ["Ciudad"],
      letter: "A",
      answers: {
        a: { Ciudad: "Ávila" },
        b: { Ciudad: "avila" },
        c: { Ciudad: "Armenia" },
      },
      votes: [],
      overrides: [],
      uniquePoints: 100,
      sharedPoints: 50,
    });
    assert.equal(board.a!.Ciudad!.kind, "shared");
    assert.equal(board.a!.Ciudad!.points, 50);
    assert.equal(board.b!.Ciudad!.points, 50);
    assert.equal(board.c!.Ciudad!.kind, "unique");
    assert.equal(board.c!.Ciudad!.points, 100);
  });

  it("zeros empty, wrong letter, and rejected answers", () => {
    const board = judge({
      playerIds: ["a", "b", "c", "d"],
      categories: ["Animal"],
      letter: "C",
      answers: {
        a: { Animal: "" },
        b: { Animal: "Perro" },
        c: { Animal: "Cebra" },
        d: { Animal: "Conejo" },
      },
      votes: [
        { category: "Animal", targetId: "d", voterId: "a", vote: "down" },
        { category: "Animal", targetId: "d", voterId: "b", vote: "down" },
        { category: "Animal", targetId: "d", voterId: "c", vote: "up" },
      ],
      overrides: [{ category: "Animal", targetId: "c", status: "invalid" }],
      uniquePoints: 100,
      sharedPoints: 50,
    });
    assert.equal(board.a!.Animal!.kind, "empty");
    assert.equal(board.b!.Animal!.kind, "letter");
    assert.equal(board.c!.Animal!.kind, "invalid");
    assert.equal(board.d!.Animal!.kind, "invalid");
    assert.equal(board.c!.Animal!.points, 0);
  });

  it("lets the host force a voted-down answer valid, but not a wrong letter", () => {
    const board = judge({
      playerIds: ["a", "b"],
      categories: ["Marca"],
      letter: "A",
      answers: { a: { Marca: "Adidas" }, b: { Marca: "Nike" } },
      votes: [{ category: "Marca", targetId: "a", voterId: "b", vote: "down" }],
      overrides: [{ category: "Marca", targetId: "a", status: "valid" }],
      uniquePoints: 100,
      sharedPoints: 50,
    });
    assert.equal(board.a!.Marca!.kind, "unique");
    assert.equal(board.b!.Marca!.kind, "letter");
    assert.equal(board.b!.Marca!.points, 0);
  });

  it("ignores a self vote and treats a tie as valid", () => {
    const board = judge({
      playerIds: ["a", "b"],
      categories: ["Color"],
      letter: "R",
      answers: { a: { Color: "Rojo" }, b: { Color: "Rosa" } },
      votes: [
        { category: "Color", targetId: "a", voterId: "a", vote: "down" },
        { category: "Color", targetId: "a", voterId: "b", vote: "down" },
        { category: "Color", targetId: "b", voterId: "a", vote: "down" },
      ],
      overrides: [],
      uniquePoints: 100,
      sharedPoints: 50,
    });
    // a's only real vote is one down, so it is rejected. b is rejected by a.
    assert.equal(board.a!.Color!.kind, "invalid");
    assert.equal(board.b!.Color!.kind, "invalid");

    const tie = judge({
      playerIds: ["a", "b", "c"],
      categories: ["Color"],
      letter: "R",
      answers: { a: { Color: "Rojo" }, b: { Color: "Rubí" }, c: { Color: "Rosa" } },
      votes: [
        { category: "Color", targetId: "a", voterId: "b", vote: "down" },
        { category: "Color", targetId: "a", voterId: "c", vote: "up" },
      ],
      overrides: [],
      uniquePoints: 100,
      sharedPoints: 50,
    });
    assert.equal(tie.a!.Color!.kind, "unique");
  });

  it("ranks ties and skips hard letters when asked", () => {
    const ranked = rankPlayers([
      { id: "a", name: "Ana", score: 50 },
      { id: "b", name: "Beto", score: 100 },
      { id: "c", name: "Cata", score: 100 },
    ]);
    assert.deepEqual(
      ranked.map((row) => [row.name, row.rank]),
      [
        ["Beto", 1],
        ["Cata", 1],
        ["Ana", 3],
      ],
    );
    const drawn = new Set<string>();
    for (let i = 0; i < 40; i += 1) {
      drawn.add(pickLetter([], ["K", "W", "X", "Ñ"], () => (i % 10) / 10).letter);
    }
    for (const hard of ["K", "W", "X", "Ñ"]) assert.equal(drawn.has(hard), false);
    assert.equal(pickLetter([], ["A", "B"], () => 0).letter, "C");
    assert.equal(cleanExcluded(["a", "A", "9", "Ñ", "ñ"]).join(","), "A,Ñ");
    assert.ok(cleanExcluded(Array.from("ABCDEFGHIJKLMNÑOPQRSTUVWXYZ")).length <= 19);
  });
});
