/**
 * A test browser must not talk on this computer: Chrome hands speech to the system, also without a window.
 * Every page gets a list of voices without a Turkish one, so Can only shows his captions.
 * @param {import('playwright-core').Browser} browser
 */
export function quiet(browser) {
  const open = browser.newPage.bind(browser)
  browser.newPage = async options => {
    const page = await open(options)
    await page.addInitScript(() => {
      speechSynthesis.getVoices = () => [{ lang: 'en-US', name: 'silent' }]
      speechSynthesis.speak = () => {}
    })
    return page
  }
  return browser
}
