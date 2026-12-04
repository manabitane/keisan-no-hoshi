import { useLayoutEffect, useRef, useState } from 'react'

const tutorialPages = [
  {
    icon: '🌱',
    title: 'どの ほしに いく？',
    body: 'ほしの しきを みて、れんしゅうしたい けいさんを えらぼう。',
  },
  {
    icon: '🚀',
    title: 'じっくり やってみよう',
    body: '「おぼえる」では、ひんとを みながら れんしゅうできるよ。',
  },
  {
    icon: '🎁',
    title: 'コインとごほうび',
    body: 'ショップでかざって、図かんでなかまをあつめよう。',
  },
  {
    icon: '✨',
    title: 'さあ、はじめよう！',
    body: 'まちがえてもだいじょうぶ。もういちどチャレンジしよう。',
  },
]

export function TutorialModal({ onClose }: { onClose: () => void }) {
  const [pageIndex, setPageIndex] = useState(0)
  const dialogRef = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (dialog.showModal) dialog.showModal()
    else dialog.setAttribute('open', '')
    return () => {
      if (dialog.close) dialog.close()
      else dialog.removeAttribute('open')
    }
  }, [])
  const page = tutorialPages[pageIndex]
  const isLast = pageIndex === tutorialPages.length - 1

  return (
      <dialog
        ref={dialogRef}
        className="tutorial-modal"
        aria-labelledby="tutorial-title"
        onCancel={(event) => { event.preventDefault(); onClose() }}
      >
        <span className="tutorial-icon" aria-hidden="true">
          {page.icon}
        </span>
        <p className="welcome">
          {pageIndex + 1}/{tutorialPages.length}
        </p>
        <h2 id="tutorial-title" aria-live="polite">{page.title}</h2>
        <p>{page.body}</p>
        <div className="tutorial-dots" aria-hidden="true">
          {tutorialPages.map((item, index) => (
            <span className={index === pageIndex ? 'selected' : ''} key={item.title} />
          ))}
        </div>
        <div className="tutorial-actions">
          <button className="secondary-action" type="button" onClick={onClose}>
            スキップ
          </button>
          <button
            className="primary-action"
            type="button"
            onClick={() => {
              if (isLast) {
                onClose()
              } else {
                setPageIndex((current) => current + 1)
              }
            }}
          >
            {isLast ? 'はじめる' : 'つぎへ'}
          </button>
        </div>
      </dialog>
  )
}
