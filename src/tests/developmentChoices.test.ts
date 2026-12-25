import { expect, it } from "vitest";
import {
  generateDevelopmentQuestion,
  generatePiQuestion,
  generateSquareQuestion,
} from "../game-engine/questions/questionGenerator";

function sequence(...values: number[]) {
  return () => values.shift() ?? 0;
}

function check(
  question: ReturnType<typeof generateDevelopmentQuestion>,
  valid: (n: number) => boolean,
) {
  const choices = question.choices ?? [];
  expect(choices).toHaveLength(4);
  expect(new Set(choices).size).toBe(4);
  expect(choices.every(Number.isInteger)).toBe(true);
  expect(
    choices.filter((n) => valid(Number(n))),
    question.prompt,
  ).toEqual([question.answer]);
}

function range(end: number) {
  return Array.from({ length: end }, (_, i) => i + 1);
}

it("checks all development operands and possible answers against the displayed problem", () => {
  const sizes = [
    [80, 8],
    [40, 40],
    [7, 12],
    [8, 9],
    [11, 1],
    [6, 6],
    [6, 6],
  ];
  sizes.forEach(([rows, cols], kind) => {
    for (let i = 0; i < rows; i++) {
      const left = [12, 18, 24, 28, 36, 42][i];
      const base = [12, 18, 24, 30, 36, 42, 48][i];
      let count = cols;
      if (kind === 2) count = range(base).filter((n) => base % n === 0).length;
      if (kind >= 5 && [12, 18, 24].includes(left)) count--;
      for (let j = 0; j < count; j++) {
        const q = generateDevelopmentQuestion(
          sequence((kind + 0.5) / 7, (i + 0.5) / rows, (j + 0.5) / count),
        );
        const [a, b] = q.prompt.match(/\d+/g)?.map(Number) ?? [];
        if (kind <= 1) check(q, (n) => n === a * b);
        if (kind === 2) check(q, (n) => a % n === 0);
        if (kind === 3) check(q, (n) => n % a === 0);
        if (kind === 4)
          check(q, (n) => range(n).filter((d) => n % d === 0).length === 2);
        if (kind >= 5) {
          expect(a).not.toBe(b);
          const answer =
            kind === 5
              ? range(Math.min(a, b))
                  .filter((n) => a % n === 0 && b % n === 0)
                  .pop()
              : range(a * b).find((n) => n % a === 0 && n % b === 0);
          check(q, (n) => n === answer);
        }
      }
    }
  });
});

it("keeps both directions of square questions integral even at the endpoints", () => {
  for (const n of range(10)) {
    const value = n + 10;
    const roll = (n - 0.5) / 10;
    check(generateSquareQuestion(sequence(roll, 0)), (x) => x === value);
    check(
      generateSquareQuestion(sequence(roll, 0.5)),
      (x) => x === value * value,
    );
  }
});

it("preserves decimal choices for pi multiplication", () => {
  for (const n of range(9)) {
    const q = generatePiQuestion(sequence((n - 0.5) / 9));
    expect(new Set(q.choices).size).toBe(4);
    expect(q.choices).toContain((314 * n) / 100);
    expect(q.answer).toBe((314 * n) / 100);
  }
});
