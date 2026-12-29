'use strict'
// The connected release adapter with actual Sarvam HTTPS requests and synthetic data.
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const {execFileSync} = require('node:child_process')
const {tmpdir} = require('node:os')
const {join} = require('node:path')
const GS = require('../web-test/src/core.js')
const createAssistant = require('../web-test/private/assistant.cjs')

async function main() {
  const apiKey = process.env.SARVAM_API_KEY
  if (!apiKey) throw new Error('The repository Sarvam secret is unavailable')
  const observed = []
  const request = async (url, options) => {
    const response = await fetch(url, options)
    const route = new URL(url).pathname
    observed.push([route, response.status])
    console.log('Sarvam', route, response.status)
    if (route === '/v2/chat/completions' && response.ok) {
      const {choices} = await response.clone().json()
      const result = choices?.[0]
      console.log('Sarvam chat completion mode', result?.finish_reason, Boolean(result?.message?.content))
    }
    return response
  }
  const assistant = createAssistant({
    env: {SARVAM_ENABLED: 'yes', SARVAM_API_KEY: apiKey},
    request
  })
  const user = {signedIn: true, id: 'isolated-verification'}
  const db = GS.initial()
  const tmp = await fs.mkdtemp(join(tmpdir(), 'gramsetu-speech-'))
  const phrases = [
    ['en', 'I need a tractor to plough my field.'],
    ['te', 'నా పొలాన్ని దున్నడానికి ట్రాక్టర్ కావాలి.'],
    ['hi', 'मुझे खेत की जुताई के लिए ट्रैक्टर चाहिए।']
  ]
  try {
    const failures = []
    for (const [lang, text] of phrases) {
      try {
        const context = {lang, consent: true}
        const spoken = await assistant.handle('speak', {...context, text}, user, db)
        const mp3 = join(tmp, lang + '.mp3')
        const wav = join(tmp, lang + '.wav')
        await fs.writeFile(mp3, Buffer.from(spoken.audio, 'base64'))
        execFileSync('ffmpeg', ['-loglevel', 'error', '-i', mp3, '-ar', '16000', '-ac', '1', wav], {stdio: 'ignore'})
        const audio = (await fs.readFile(wav)).toString('base64')
        const {transcript} = await assistant.handle('transcribe', {...context, audio, type: 'audio/wav'}, user, db)
        const match = await assistant.handle('assist', {...context, task: 'match', text: transcript}, user, db)
        console.log(lang + '-IN', 'synthetic transcript', JSON.stringify(transcript), 'match', match.service || '(none)')
        assert.equal(match.service, 'tractor', 'The synthetic request did not match tractor for ' + lang)
        console.log('PASS', lang + '-IN', 'playable Bulbul v3 audio, Saaras v4 transcript and Sarvam 105B tractor match')
      } catch (error) {
        failures.push(lang)
        console.log('FAIL', lang + '-IN', error.code || error.message)
      }
    }
    assert.deepEqual(failures, [], 'Some scripted language checks did not pass')
    assert.equal(observed.length, 9)
    assert(observed.every(([, status]) => status >= 200 && status < 300))
  } finally {
    await fs.rm(tmp, {recursive: true, force: true})
  }
}
main().catch(error => {
  console.error('Sarvam verification incomplete:', error.code || error.message)
  process.exitCode = 1
})
