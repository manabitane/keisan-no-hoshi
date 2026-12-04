/** Four nearby, distinct choices inside the number range for an introductory area. */
export function smallChoices(answer: number, max: number, rng: () => number): number[] {
  const choices = [answer]
  for (let distance = 1; choices.length < 4; distance += 1) {
    for (const value of [answer - distance, answer + distance]) {
      if (value >= 1 && value <= max && choices.length < 4) choices.push(value)
    }
  }
  for (let i = choices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    ;[choices[i], choices[j]] = [choices[j], choices[i]]
  }
  return choices
}
