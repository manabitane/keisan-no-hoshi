import { expect, it } from 'vitest'
import { createLocalStorageSaveRepository } from '../repositories/saveRepository'
import phase17 from './fixtures/phase17.json'

// ce1174e の applySessionResult で九九を2回記録し、当時のリポジトリで保存したデータ。
it('loads the Phase 17 player, coins, sessions and fact progress unchanged', () => {
  const storage = window.localStorage
  const key = 'kukucchi-save-v1'
  const previous = storage.getItem(key)
  try {
    storage.setItem(key, JSON.stringify(phase17))
    const { data, error } = createLocalStorageSaveRepository(storage).loadState()
    expect(error).toBeNull()
    expect(data.player?.nickname).toBe(phase17.player.nickname)
    expect(data.player?.coins).toBe(phase17.player.coins)
    expect(data.progress.history).toHaveLength(2)
    expect(data.progress.history).toEqual(phase17.progress.history)
    expect(data.progress.facts).toEqual(phase17.progress.facts)
  } finally {
    if (previous === null) storage.removeItem(key)
    else storage.setItem(key, previous)
  }
})
