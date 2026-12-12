import type { AnswerValue, Question } from "../../types/game";
import { formatAnswerValue } from "../../game-engine/questions/answer";
import { parseFactId } from "../../game-engine/questions/factIds";
import { formatNumericOperand } from "../../game-engine/questions/rational";
import {
  getNumericAreaById,
  isNumericAreaId,
  numericCalculationSymbols,
} from "../../data/numericAreas";

const operators = {
  add: "たす",
  subtract: "ひく",
  multiply: "かける",
  divide: "わる",
};

function readFraction(n: number, d: number) {
  return d === 1 ? String(n) : `${d}分の${n}`;
}

const digitReadings = "れい いち に さん よん ご ろく なな はち きゅう".split(" ");

function readDecimal(text: string) {
  return text.replace(/\.(\d+)/, (_, digits: string) =>
    "てん" + [...digits].map(d => digitReadings[Number(d)]).join(" "),
  );
}

export function FractionValue({
  numerator,
  denominator,
}: {
  numerator: number;
  denominator: number;
}) {
  if (denominator === 1) return <span>{numerator}</span>;
  return (
    <span
      className="fraction-value"
      role="img"
      aria-label={readFraction(numerator, denominator)}
    >
      <span aria-hidden="true">{numerator}</span>
      <span aria-hidden="true">{denominator}</span>
    </span>
  );
}

export function MathValue({ value }: { value: AnswerValue }) {
  if (typeof value === "object" && value.kind === "remainder") {
    return <span className="remainder-value">{formatAnswerValue(value)}</span>;
  }
  if (typeof value === "object" && value.kind === "decimal") {
    const text = formatAnswerValue(value);
    return (
      <span role="img" aria-label={readDecimal(text)}>
        {text}
      </span>
    );
  }
  return typeof value === "object" && value.kind === "fraction" ? (
    <FractionValue
      numerator={value.numerator}
      denominator={value.denominator}
    />
  ) : (
    <span>{formatAnswerValue(value)}</span>
  );
}

export function MathQuestion({ question }: { question: Question }) {
  const fact = parseFactId(question.id);
  if (
    !fact ||
    (fact.operation !== "fraction" && fact.operation !== "decimal") ||
    !fact.numericOperands ||
    !isNumericAreaId(fact.areaId)
  )
    return <>{question.prompt}</>;
  const [a, ad, b, bd] = fact.numericOperands;
  const calculation = getNumericAreaById(fact.areaId).generator.calculation;
  const symbol = numericCalculationSymbols[calculation];
  if (fact.operation === "decimal") {
    const operand = (n: number, d: number) =>
      readDecimal(formatNumericOperand("decimal", n, d));
    return (
      <span
        role="img"
        aria-label={`${operand(a, ad)} ${operators[calculation]} ${operand(b, bd)}`}
      >
        {question.prompt}
      </span>
    );
  }
  return (
    <span
      className="fraction-expression"
      role="img"
      aria-label={`${readFraction(a, ad)} ${operators[calculation]} ${readFraction(b, bd)}`}
    >
      <FractionValue numerator={a} denominator={ad} />
      <span aria-hidden="true">{symbol}</span>
      <FractionValue numerator={b} denominator={bd} />
    </span>
  );
}
