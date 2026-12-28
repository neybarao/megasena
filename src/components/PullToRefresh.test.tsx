import { beforeEach, describe, expect, it, vi } from 'vitest'

const harness = vi.hoisted(() => ({
  listeners: {} as Record<string, (event: unknown) => void>,
  effects: [] as Array<() => unknown>,
}))
vi.mock('react', () => ({
  useRef: (value: unknown) => ({ current: value === null ? {
    addEventListener: (name: string, handler: (event: unknown) => void) => { harness.listeners[name] = handler },
    removeEventListener: vi.fn(),
  } : value }),
  useState: (value: unknown) => [value, vi.fn()],
  useEffect: (effect: () => unknown) => { harness.effects.push(effect) },
}))
vi.mock('@phosphor-icons/react', () => ({ ArrowDown: () => null }))
import { PullToRefresh } from './PullToRefresh'

const onRefresh = vi.fn()

function touch(x: number, y: number, count = 1) {
  return { touches: Array.from({ length: count }, () => ({ clientX: x, clientY: y })), cancelable: true, preventDefault: vi.fn() }
}

beforeEach(() => {
  vi.unstubAllGlobals()
  harness.listeners = {}
  harness.effects = []
  vi.stubGlobal('Element', class {})
  vi.stubGlobal('window', { scrollY: 0 })
  onRefresh.mockClear()
  PullToRefresh({ refreshing: false, onRefresh, children: null })
  harness.effects.forEach((effect) => effect())
})

describe('pull to refresh', () => {
  it('refreshes once after a sufficient downward pull', () => {
    harness.listeners.touchstart(touch(50, 100))
    const move = touch(50, 270)
    harness.listeners.touchmove(move)
    harness.listeners.touchend({})
    harness.listeners.touchend({})
    expect(move.preventDefault).toHaveBeenCalled()
    expect(onRefresh).toHaveBeenCalledOnce()
  })

  it.each(['short', 'horizontal', 'cancel', 'scrolled', 'multitouch'])('does not refresh for %s gestures', (kind) => {
    if (kind === 'scrolled') window.scrollY = 100
    harness.listeners.touchstart(touch(50, 100))
    harness.listeners.touchmove(touch(kind === 'horizontal' ? 400 : 50, kind === 'short' ? 140 : 270, kind === 'multitouch' ? 2 : 1))
    if (kind === 'cancel') harness.listeners.touchcancel({})
    harness.listeners.touchend({})
    expect(onRefresh).not.toHaveBeenCalled()
  })
})
