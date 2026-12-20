import { expect, test } from 'claude-code/testing'

const BAND = { plugin: 'midnight-circuit', component: 'AbovePrompt', surface: 'desktop', props: {} } as const

test('a finished turn shows its lap time and the chequered flag; an error shows red', async ($, on) => {
  on('turn.start', (_, e) => e as never)
  on('turn.complete', () => ({ text: '' }))

  await $.turn.complete({ turnId: 't1', answer: 'hi', durationMs: 92418, isAborted: false, reason: 'answer' } as never)
  let ui = await $.ui.mount(BAND as never)
  expect((await ui.find({ type: 'Text', text: /LAP 1 · 1:32\.418/ }))?.text).toBe('LAP 1 · 1:32.418')
  expect(await ui.find({ type: 'Text', text: /CHEQUERED/ })).toBeTruthy()
  await ui.unmount()

  await $.turn.complete({ turnId: 't2', answer: '', durationMs: 5, isAborted: false, reason: 'error' } as never)
  ui = await $.ui.mount(BAND as never)
  expect(await ui.find({ type: 'Text', text: /RED FLAG/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /LAP 2 · 0:00\.005/ })).toBeTruthy()
})
