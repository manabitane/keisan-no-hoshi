import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import {
  PRE_MIGRATION_BACKUP_KEY,
  PRE_RESTORE_BACKUP_KEY,
  STORAGE_KEY,
} from '../repositories/saveRepository'
import { createPlayerFromOnboarding } from '../storage/saveData'

function previousRecord() {
  const data = createPlayerFromOnboarding({
    nickname: 'まえのきろく',
    icon: 'たまご',
    learningLevel: 'first',
    soundEnabled: false,
  })
  data.player!.coins = 432
  data.player!.exp = 120
  data.player!.level = 3
  data.progress.ownedUfos = ['boss-3-ufo']
  data.progress.equippedUfoId = 'boss-3-ufo'
  data.progress.categoryCorrect = { 'multiplication:3': 24 }
  data.tutorial.homeSeen = true
  return data
}

function recoveryPanel() {
  return within(document.querySelector('.onboarding-recovery') as HTMLElement)
}

beforeEach(() => {
  window.localStorage.clear()
  window.location.hash = '#/onboarding'
})

describe('onboarding save recovery', () => {
  it('offers import before creating a profile without writing an empty save or exporting it as a backup', async () => {
    const user = userEvent.setup()
    const write = vi.spyOn(Storage.prototype, 'setItem')
    try {
      render(<App />)
      await user.click(screen.getByText('まえのきろくをひきつぐ'))
      expect(
        recoveryPanel().getByLabelText('貼り付け用セーブデータ'),
      ).toBeVisible()
      expect(
        screen.queryByRole('button', { name: 'データをほぞんする' }),
      ).not.toBeInTheDocument()
      expect(
        screen.queryByLabelText('コピー用セーブデータ'),
      ).not.toBeInTheDocument()
      expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
      expect(write).not.toHaveBeenCalled()
    } finally {
      write.mockRestore()
    }
  })

  it.each([14, 15])(
    'restores a v%s backup directly into the original player and inventory',
    async (version) => {
      const user = userEvent.setup()
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
      try {
        render(<App />)
        await user.click(screen.getByText('まえのきろくをひきつぐ'))
        const data = { ...previousRecord(), version }
        fireEvent.change(
          recoveryPanel().getByLabelText('貼り付け用セーブデータ'),
          {
            target: { value: JSON.stringify(data) },
          },
        )
        await user.click(
          recoveryPanel().getByRole('button', { name: 'データをひきつぐ' }),
        )
        expect(
          await screen.findByRole('heading', { name: 'ホーム' }),
        ).toBeInTheDocument()
        const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!)
        expect(stored.version).toBe(15)
        expect(stored.player).toEqual(data.player)
        expect(stored.progress.ownedUfos).toEqual(data.progress.ownedUfos)
        expect(stored.progress.equippedUfoId).toBe(data.progress.equippedUfoId)
        expect(stored.progress.categoryCorrect).toEqual(
          data.progress.categoryCorrect,
        )
        expect(confirm).toHaveBeenCalledOnce()
      } finally {
        confirm.mockRestore()
      }
    },
  )

  it('does not write or navigate when the restore is cancelled', async () => {
    const user = userEvent.setup()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    try {
      render(<App />)
      await user.click(screen.getByText('まえのきろくをひきつぐ'))
      fireEvent.change(
        recoveryPanel().getByLabelText('貼り付け用セーブデータ'),
        {
          target: { value: JSON.stringify(previousRecord()) },
        },
      )
      await user.click(
        recoveryPanel().getByRole('button', { name: 'データをひきつぐ' }),
      )
      expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
      expect(
        screen.getByRole('heading', { name: 'けいさんのほし' }),
      ).toBeInTheDocument()
    } finally {
      confirm.mockRestore()
    }
  })

  it.each(['{broken', JSON.stringify({ ...previousRecord(), version: 99 })])(
    'blocks new-profile submission over an unreadable original and retains raw export: %s',
    async (raw) => {
      window.localStorage.setItem(STORAGE_KEY, raw)
      render(<App />)
      expect(screen.getByRole('button', { name: 'はじめる' })).toBeDisabled()
      expect(document.querySelector('.onboarding-recovery')).toHaveAttribute(
        'open',
      )
      fireEvent.submit(document.querySelector('.setup-form')!)
      await waitFor(() =>
        expect(window.localStorage.getItem(STORAGE_KEY)).toBe(raw),
      )
      expect(recoveryPanel().getByLabelText('元のセーブデータ')).toHaveValue(
        raw,
      )
      expect(
        screen.queryByRole('heading', { name: 'ホーム' }),
      ).not.toBeInTheDocument()
    },
  )

  it('keeps existing recovery snapshots available without restoring them automatically', () => {
    const raw = JSON.stringify(previousRecord())
    window.localStorage.setItem(PRE_MIGRATION_BACKUP_KEY, raw)
    window.localStorage.setItem(PRE_RESTORE_BACKUP_KEY, raw)
    render(<App />)
    expect(
      recoveryPanel().getByRole('button', {
        name: 'いこうまえのデータをほぞんする',
      }),
    ).toBeInTheDocument()
    expect(
      recoveryPanel().getByRole('button', {
        name: 'ひきつぎまえのデータをほぞんする',
      }),
    ).toBeInTheDocument()
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(window.localStorage.getItem(PRE_MIGRATION_BACKUP_KEY)).toBe(raw)
    expect(window.localStorage.getItem(PRE_RESTORE_BACKUP_KEY)).toBe(raw)
  })

  it('does not claim recovery or replace the unreadable original if storing the import fails', async () => {
    const user = userEvent.setup()
    const raw = '{broken'
    window.localStorage.setItem(STORAGE_KEY, raw)
    render(<App />)
    fireEvent.change(recoveryPanel().getByLabelText('貼り付け用セーブデータ'), {
      target: { value: JSON.stringify(previousRecord()) },
    })
    const write = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new DOMException('full', 'QuotaExceededError')
      })
    try {
      await user.click(
        recoveryPanel().getByRole('button', { name: 'データをひきつぐ' }),
      )
      expect(recoveryPanel().getByRole('status')).toHaveTextContent(
        'もとのデータは そのままです',
      )
      expect(window.localStorage.getItem(STORAGE_KEY)).toBe(raw)
      expect(screen.getByRole('button', { name: 'はじめる' })).toBeDisabled()
      expect(
        screen.queryByRole('heading', { name: 'ホーム' }),
      ).not.toBeInTheDocument()
    } finally {
      write.mockRestore()
    }
  })
})
