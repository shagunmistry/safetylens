import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { clearRecallCache } from '../lib/recallCache'

afterEach(() => {
  cleanup()
  clearRecallCache()
})
