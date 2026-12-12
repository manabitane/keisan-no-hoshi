import { useState } from 'react'
import { AnswerControls } from '../../components/game/AnswerControls'
import { MathQuestion, MathValue } from '../../components/game/MathValue'
import { isCorrectAnswer } from '../../game-engine/questions/answer'
import { questionForReviewFact } from '../../game-engine/review/planetReview'
import type { AnswerResult } from '../../types/game'
import type { ProgressData } from '../../types/save'

// A private extra try: the completed session and its rewards are already final.
export function HintRetry({ results, facts }: {
  results: AnswerResult[]
  facts: ProgressData['facts']
}) {
  const [question] = useState(() => {
    for (const result of results) {
      const fact = facts[result.questionId]
      if (!result.hintUsed || !fact) continue
      const candidate = questionForReviewFact(fact)
      if (candidate?.choices?.length === 4) return candidate
    }
    return null
  })
  const [correct, setCorrect] = useState<boolean | null>(null)
  if (!question) return null
  return (
    <details className="hint-retry">
      <summary>ひんとを みた もんだいに もういちど</summary>
      <p>こんどは ひんとなしで 1もん。きろくは かわらないよ。</p>
      <h2><MathQuestion question={question} /></h2>
      {correct === null ? (
        <AnswerControls
          question={question}
          answerMode="choice"
          inputValue=""
          onInputChange={() => undefined}
          onAnswer={answer => setCorrect(isCorrectAnswer(question, answer))}
          disabled={false}
        />
      ) : (
        <p role="status">
          {correct ? 'ひんとなしで できたね！' : 'いっしょに たしかめよう。こたえは '}
          {!correct && <MathValue value={question.answer} />}
        </p>
      )}
    </details>
  )
}
