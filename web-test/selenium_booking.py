"""Isolated, phone-width Selenium journey. Run via node web-test/selenium.cjs."""
import json
import os
import secrets
import sys
from datetime import date, timedelta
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


def pick_slot(day, hour, provider):
    # Select the exact day and hour on the visible calendar. An automatically
    # selected provider on a different day must never count as a successful test.
    for field, value in [('date', day), ('hour', hour)]:
        target = f'[data-act={field}][data-arg="{value}"]'
        click(target)
        visible(target+'[aria-pressed=true]')
    shows('[data-act=provider][aria-pressed=true]', provider)
    fit()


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


def photo(name, target=None):
    if os.environ.get('SHOTS'):
        if target:
            driver.execute_script("arguments[0].scrollIntoView({block:'center',behavior:'instant'})", visible(target))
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


def farm_booking():
    # The house-help booking already occupies part of tomorrow on this account.
    workday = (date.fromisoformat(fixture['tomorrow']) + timedelta(days=1)).isoformat()
    for service, name, price in [('tractor', 'QA Tractor', '1000'), ('workers', 'QA Crew', '500')]:
        visit('provider')
        click('.bar [data-arg=listings]')
        click('[data-act=join]')
        enter('#providerName', name)
        choose('#svc', service)
        choose('#base', 'wana')
        enter('#price', price)
        assert visible('#t_7').is_selected()
        click('#trained')
        click('form[data-submit=provider] button.primary')
        shows('main', name)
        visit('admin')
        shows('main', name)
        click('input[id^=verifyP]')
        ref = visible('[data-act=approve]').get_attribute('data-arg')
        click('[data-act=approve]')
        visible('[data-act=suspend][data-arg='+ref+']')

    visit('customer')
    click('.bar [data-arg=home]')
    click('[data-act=service][data-arg=tractor]')
    pick_slot(workday, 7, 'QA Tractor')
    click('[data-act=add]')
    click('main [data-arg=home]')
    click('[data-act=service][data-arg=workers]')
    shows('[data-act=provider]', 'QA Crew')
    assert visible('[data-act=hour].on').get_attribute('data-arg') == '7'
    shows('.farmInfo', 'Tractor and crew together')
    click('[data-act=add]')
    shows('main', '₹1,500')
    shows('.farmInfo', 'One provider')
    assert visible('main').text.count('07:00') == 2
    fit()
    click('[data-arg=checkout]')
    enter('#person', 'Farm QA')
    enter('#note', 'Please coordinate both jobs')
    click('form[data-submit=checkout] button.primary')
    choose('#consult', 'book')
    shows('[data-act=order]', 'Request both together · ₹1,500')
    for language in ['1', '2', '0']:
        choose('#lang', language)
        visible('.farmInfo')
        fit()
    photo('farm-review')

    # A schedule change while the customer reviews the quote must preserve
    # the cart and note without sending a partial order or moving it silently.
    def toggle_morning():
        visit('provider')
        click('.bar [data-arg=listings]')
        click('[data-act=editRoster][data-arg='+ref+']')
        click('#t_7')
        click('form[data-submit=provider] button.primary')
        visible('[data-act=editRoster][data-arg='+ref+']')
        visit('customer')

    toggle_morning()
    shows('#cartWarning', 'Farm workers')
    assert not driver.find_elements(By.CSS_SELECTOR,'[data-act=order]')
    shows('#cartWarning', '09:00 IST')
    fit()
    photo('farm-alternatives', '#cartWarning')
    toggle_morning()
    shows('[data-act=order]', 'Request both together · ₹1,500')
    shows('main', 'Please coordinate both jobs')
    assert visible('main').text.count('07:00') == 2
    photo('farm-request', '#consult')
    click('[data-act=order]')
    shows('main', 'Waiting for provider')
    shows('.farmLink', '₹1,500')
    assert not visible('main').find_elements(By.CSS_SELECTOR,'[data-act=reschedule]')
    assert not driver.find_element(By.ID, 'toast').text
    visit('provider')
    click('.bar [data-arg=work]')
    farm_request = 'main button[data-act=job]'
    shows(farm_request, 'Tractor and crew together')
    shows(farm_request, '₹1,500')
    assert len(driver.find_elements(By.CSS_SELECTOR, farm_request)) == 2  # one pair + house help
    click(farm_request)
    shows('main', 'Please coordinate both jobs')
    assert 'Library gate' not in visible('main').text
    shows('.farmLink', 'separate crew')
    shows('[data-arg=accept]', 'Accept both · ₹1,500')
    fit()
    photo('farm-provider', '.farmLink')
    click('[data-arg=accept]')
    shows('main','Confirmed')
    visit('customer')
    shows('main','Confirmed')
    driver.refresh()
    click('.bar [data-arg=jobs]')
    shows('main', 'Farm workers')
    rows = [el.text for el in driver.find_elements(By.CSS_SELECTOR, farm_request)]
    assert len(rows) == 3 and all('Confirmed' in row for row in rows), rows
    assert sum('07:00' in row for row in rows) == 2
    assert any('Tractor ploughing' in row and '₹1,000' in row for row in rows)
    assert any('Farm workers' in row and '₹500' in row for row in rows)
    fit()
    photo('farm-confirmed')
    print('PASS Selenium Wanaparthy 509103, 07:00 tractor + workers on one provider account, changed schedule, INR 1500, both confirmed after reload')

    # Reverse the lines and start the tractor during the crew shift.
    # Offer a real joint slot before checkout, then exercise the quote path.
    next_day = (date.fromisoformat(workday) + timedelta(days=1)).isoformat()
    click('.bar [data-arg=home]')
    click('[data-act=service][data-arg=workers]')
    pick_slot(next_day, 7, 'QA Crew')
    click('[data-act=add]')
    click('main [data-arg=home]')
    click('[data-act=service][data-arg=tractor]')
    click('[data-act=hour][data-arg="9"]')
    shows('main', 'hours overlap')
    click('[data-act=add]')
    shows('#cartWarning', 'hours overlap')
    assert not driver.find_elements(By.CSS_SELECTOR,'[data-arg=checkout]')
    click('[data-act=adjustCart][data-arg="time-1-7"]')
    shows('.farmInfo','Tractor and crew together')
    assert visible('main').text.count('07:00') == 2
    click('[data-arg=checkout]')
    enter('#person', 'Farm QA')
    click('form[data-submit=checkout] button.primary')
    choose('#consult','ask')
    click('[data-act=order]')
    shows('main','Checking conditions')
    visit('provider')
    click('.bar [data-arg=work]')
    shows(farm_request, 'Checking conditions')
    click(farm_request)
    shows('[data-arg=accept]', 'Quote for both · ₹1,500')
    click('[data-arg=accept]')
    shows('main','Quote ready')
    visit('customer')
    shows('[data-arg=agree]', 'Confirm both · ₹1,500')
    click('[data-arg=agree]')
    wait.until(EC.alert_is_present()).accept()
    shows('main','Confirmed')
    shows('[data-arg=cancel]', 'Cancel both')
    click('[data-arg=cancel]')
    wait.until(EC.alert_is_present()).accept()
    shows('main','Cancelled')
    click('.bar [data-arg=jobs]')
    rows = [el.text for el in driver.find_elements(By.CSS_SELECTOR, farm_request)]
    assert sum('Cancelled' in row for row in rows) == 2
    assert sum('Confirmed' in row for row in rows) == 3
    print('PASS Selenium overlapping starts corrected before checkout, one joint quote, confirmation and cancellation of both lines')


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
    farm_booking()
finally:
    driver.quit()
