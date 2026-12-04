import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { MathQuestion, MathValue } from "../components/game/MathValue";

it("reads both fractions and the operation as one expression", () => {
  const view = render(
    <MathQuestion
      question={{
        id: "fraction:fraction-add-same:[1,4,2,4]",
        category: "fraction-add-same",
        prompt: "1/4 + 2/4",
        answer: 0,
        difficulty: 1,
      }}
    />,
  );
  expect(view.getByRole("img", { name: "4分の1 たす 4分の2" })).toBeTruthy();
});

it("preserves the zero in the hundredths expression and answer", () => {
  const view = render(
    <MathQuestion
      question={{
        id: "decimal:decimal-add-hundredths:[5,100,1,100]",
        category: "decimal-add-hundredths",
        prompt: "0.05 + 0.01",
        answer: 0,
        difficulty: 1,
      }}
    />,
  );
  expect(
    view.getByRole("img", { name: "0てんれい ご たす 0てんれい いち" })
      .textContent,
  ).toBe("0.05 + 0.01");
  view.rerender(<MathValue value={{ kind: "decimal", value: "0.06" }} />);
  expect(view.getByRole("img", { name: "0てんれい ろく" }).textContent).toBe(
    "0.06",
  );
  view.rerender(
    <MathValue value={{ kind: "fraction", numerator: 3, denominator: 4 }} />,
  );
  expect(view.getByRole("img", { name: "4分の3" })).toBeTruthy();
});
