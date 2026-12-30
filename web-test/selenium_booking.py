"""Isolated, phone-width Selenium journey. Run via node web-test/selenium.cjs."""
import json
import os
import secrets
import sys
from pathlib import Path
from urllib.parse import urlsplit

from selenium import webdriver
from selenium.common.exceptions import StaleElementReferenceException
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait

fixture = json.load(sys.stdin)
origins = fixture['origins']
oauth = fixture['oauth']
assert all(urlsplit(url).hostname == '127.0.0.1' for url in [*origins.values(), *oauth.values()])
options = webdriver.ChromeOptions()
if os.environ.get('GS_CHROME'):
    options.binary_location = os.environ['GS_CHROME']
for flag in ['--headless=new', '--disable-dev-shm-usage', '--disable-gpu', '--remote-debugging-pipe']:
    options.add_argument(flag)
options.accept_insecure_certs = True  # temporary loopback certificates only
options.add_experimental_option('mobileEmulation', {'deviceMetrics': {
    'width': 360, 'height': 740, 'pixelRatio': 1, 'mobile': True, 'touch': True,
}})
driver = webdriver.Chrome(service=Service(os.environ.get('GS_DRIVER')), options=options)
wait = WebDriverWait(driver, 16, poll_frequency=0.15, ignored_exceptions=(StaleElementReferenceException,))
windows = {}


def visible(selector):
    return wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, selector)),selector)


def click(selector):
    def ready(browser):
        el = browser.find_element(By.CSS_SELECTOR, selector)
        if not el.is_displayed() or not el.is_enabled():
            return False
        browser.execute_script("arguments[0].scrollIntoView({block:'center',behavior:'instant'})", el)
        el.click()
        return True
    wait.until(ready, selector)


def enter(selector, value):
    element = visible(selector)
    element.clear()
    element.send_keys(value)


def choose(selector, value):
    # The first area sync may replace the menu while the user is selecting.
    # Resolve it again after a render and verify the selected value.
    def selected(browser):
        field = browser.find_element(By.CSS_SELECTOR, selector)
        if field.get_property('value') != value:
            Select(field).select_by_value(value)
        return browser.find_element(By.CSS_SELECTOR, selector).get_property('value') == value
    wait.until(selected, selector)


def shows(selector, content):
    wait.until(lambda b: content in b.find_element(By.CSS_SELECTOR, selector).text, selector + ' ' + content)


def visit(role):
    if role not in windows:
        driver.switch_to.new_window('tab')
        windows[role] = driver.current_window_handle
        driver.get(origins[role] + '/')
    else:
        driver.switch_to.window(windows[role])
    shows('#status', 'Connected')


def photo(name):
    if os.environ.get('SHOTS'):
        path = Path(os.environ['SHOTS'])
        path.mkdir(exist_ok=True,parents=True)
        driver.save_screenshot(str(path / ('selenium-'+name+'.png')))


def fit():
    assert driver.execute_script('return innerWidth===360 && document.documentElement.scrollWidth<=361')


def create(role):
    if role == 'customer':
        click('[data-act=signIn]')
    click('[data-act=authMode]')
    enter('#accountEmail', role+'@example.invalid')
    password = secrets.token_urlsafe(20)
    enter('#accountPassword', password)
    enter('#accountPhone','9000000000')
    click('form[data-submit=account] button.primary')
    visible('nav.bar')
    return password


def provider_logout():
    click('.bar [data-arg=device]')
    click('[data-act=logout]')
    wait.until(EC.alert_is_present()).accept()
    visible('.authSheet')


def google_provider():
    # The test issuer is local. The deployed URL and real Google form are
    # checked separately, without sending a password to Google from CI.
    entry = oauth['customer'] + '/provider.html'
    driver.get(oauth['provider']+'/')
    visible('#localIdentity')
    assert driver.current_url == entry+'?entry=web'
    shows('main','Provider sign-in')
    click('#localIdentity')
    enter('#accountPhone','900')
    click('form[data-submit=account] button.primary')
    visible('#accountPhone[aria-invalid=true]')
    enter('#accountPhone','+91 90000 00000')
    click('form[data-submit=account] button.primary')
    visible('.bar [data-arg=listings]')
    fit()
    driver.refresh()
    visible('.bar [data-arg=listings]')
    driver.get(oauth['customer']+'/')
    visible('[data-act=signIn]')
    click('[data-act=signIn]')
    click('#localIdentity')
    enter('#accountPhone','9000000000')
    click('form[data-submit=account] button.primary')
    visible('.quickLogin[data-arg=more]')
    driver.get(entry)
    visible('.bar [data-arg=listings]')
    provider_logout()
    visible('#localIdentity')
    assert driver.current_url == entry
    driver.get(oauth['customer']+'/')
    visible('.quickLogin[data-arg=more]')
    driver.get(entry)
    click('#localIdentity')
    visible('.bar [data-arg=listings]')
    assert not driver.find_elements(By.ID,'accountPhone')
    print('PASS Selenium simulated signed Google identity, legacy and APK URLs, first-time mobile retry, same-tab role separation, sign-out and return')


try:
    print('Selenium Chrome',driver.capabilities['browserVersion'],'360 x 740')
    google_provider()
    driver.get(origins['customer']+'/?practice=wana')
    shows('#demoState','Choose a time')
    click('#demoNext')
    shows('#demoState','Practice quote ready')
    shows('main','₹300')
    click('#demoNext')
    shows('#demoState','Practice booking confirmed')
    fit()
    photo('practice')
    click('#demoNext')
    shows('#demoState','Practice booking cancelled')
    assert driver.execute_script("return performance.getEntriesByType('resource').every(r=>!r.name.includes('/api/'))")
    print('PASS separate practice quote, confirmation, cancellation, zero API calls')
    visit('customer')
    create('customer')
    click('[data-act=pickArea][data-arg=wana]')
    enter('#landmark', 'Library gate')
    click('form[data-submit=address] button.primary')
    shows('main','509103')
    visible('#find')
    for lang in ['1','2','0']:
        choose('#lang',lang)
        visible('.planBox')
        fit()
    photo('planner')
    enter('#find','House help tomorrow at 9 am for two hours')
    click('[data-act=smartSearch]')
    click('#shareOnce')
    shows('main h1','House help')
    assert visible('[data-act=date].on').get_attribute('data-arg') == fixture['tomorrow']
    assert visible('[data-act=hour].on').get_attribute('data-arg') == '9'
    assert not driver.find_elements(By.CSS_SELECTOR,'[data-act=add]')
    click('[data-act=interest][data-arg=add]')
    shows('#slotRequest','Request saved')
    click('.bar [data-arg=jobs]')
    shows('.savedRequest','09:00 IST · 2 × hour')
    assert not driver.find_elements(By.CSS_SELECTOR,'[data-act=job]')
    photo('waiting')
    driver.refresh()
    visit('customer')
    click('.bar [data-arg=jobs]')
    shows('.savedRequest','Waiting for a provider')
    print('PASS Wanaparthy 509103, no false booking, two-hour request persisted across reload')
    visit('provider')
    password = create('provider')
    provider_logout()
    assert driver.current_url == origins['customer']+'/provider.html'
    enter('#accountEmail','provider@example.invalid')
    enter('#accountPassword',password)
    click('form[data-submit=account] button.primary')
    visible('.bar [data-arg=listings]')
    driver.refresh()
    visible('.bar [data-arg=listings]')
    print('PASS real password sign-in with a disposable provider account, sign-out and session restoration')
    click('.bar [data-arg=listings]')
    click('[data-act=join]')
    enter('#providerName','Practice services')
    choose('#svc','helper')
    choose('#base','wana')
    enter('#price','240')
    assert visible('#a_wana').is_selected() and visible('#t_9').is_selected()
    click('#trained')
    click('form[data-submit=provider] button.primary')
    visible('[data-act=editRoster]')
    visit('admin')
    enter('#accountEmail',fixture['email'])
    enter('#accountPassword',fixture['pass'])
    click('form[data-submit=account] button.primary')
    visible('#newPassword')
    enter('#accountPassword',fixture['pass'])
    enter('#newPassword',fixture['replacement'])
    click('form[data-submit=account] button.primary')
    shows('main','Village service requests')
    shows('main','House help')
    assert 'Library gate' not in visible('main').text
    click('input[id^=verifyP]')
    click('[data-act=approve]')
    visible('[data-act=suspend]')
    visit('customer')
    shows('.savedRequest','Provider available')
    click('[data-act=reviewRequest]')
    shows('[data-act=provider]','₹480')
    click('[data-act=add]')
    click('[data-arg=checkout]')
    enter('#person','Customer QA')
    click('form[data-submit=checkout] button.primary')
    shows('main','₹480')
    photo('review')
    click('[data-act=order]')
    shows('main','Checking conditions')
    visit('provider')
    click('[data-act=job]')
    assert 'Library gate' not in visible('main').text
    click('details:has(#brief) summary')
    click('[data-act=askWork]')
    click('#shareOnce')
    shows('#brief','Could you confirm the cleaning requirements?')
    shows('#brief','₹480')
    shows('#brief','09:00 IST')
    click('details:has(#brief) summary')
    print('PASS provider Sarvam question keeps actual quote and time without sending a chat')
    click('[data-act=jobAction][data-arg=accept]')
    shows('main','Quote ready')
    visit('customer')
    click('[data-act=jobAction][data-arg=agree]')
    wait.until(EC.alert_is_present()).accept()
    shows('main','Confirmed')
    shows('main','₹480')
    photo('confirmed')
    driver.refresh()
    visible('nav.bar')
    click('.bar [data-arg=jobs]')
    shows('[data-act=job]','Confirmed')
    assert len(driver.find_elements(By.CSS_SELECTOR,'[data-act=job]')) == 1
    assert not driver.find_elements(By.CSS_SELECTOR,'.savedRequest')
    visit('provider')
    shows('main','Confirmed')
    shows('main','Library gate')
    print('PASS Selenium approval, customer order, provider quote, customer confirmation, one booking after reload, 2 hours x INR 240 = INR 480')
finally:
    driver.quit()
