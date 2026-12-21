const { chromium } = require('playwright')
const assert = require('node:assert/strict')

async function run(browser) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  page.setDefaultTimeout(4000)
  const base = process.argv[2] || 'http://127.0.0.1:5173/VueEx/'
  const frame = page.frameLocator('iframe[title$="완성 화면"]')
  const find = selector => frame.locator(selector)
  const button = name => frame.getByRole('button', { name, exact: true }).first()
  const click = name => button(name).click()
  const fill = (value, selector = 'input') => find(selector).fill(value)
  const select = (value, selector = 'select') => find(selector).selectOption(value)
  const check = async (value, selector = 'body') => {
    await find(selector).filter({ hasText: value }).first().waitFor()
    const text = await find(selector).innerText()
    assert.ok(text.includes(value), JSON.stringify({ value, text }))
  }
  const count = async (selector, n) => assert.equal(await find(selector).count(), n)
  async function test(slug, scenario) {
    try {
      await page.goto('about:blank')
      await page.goto(base + '#/exercise/projects/' + slug)
      await page.getByRole('button', { name: '모바일', exact: true }).click()
      await frame.locator('.demo').waitFor()
      await scenario()
      console.log('PASS', slug)
    } catch (error) {
      console.error('FAIL', slug, error.message.slice(0, 450))
      process.exitCode = 1
    }
  }

  await test('board', async () => {
    for (const title of ['새 글', '다른 글']) {
      if (title === '다른 글') await fill('공지')
      await click('글 작성')
      await fill(title)
      await fill('내용 확인', 'textarea')
      await click('저장')
      await check('내용 확인', 'article')
      await click('목록')
      await check(title, 'ul')
    }
    await page.getByRole('button', { name: '전체 화면으로 보기' }).click()
    await check('다른 글', 'ul')
    await page.getByRole('button', { name: '닫기', exact: true }).click()
    await check('다른 글', 'ul')
    await page.getByRole('button', { name: '전체 화면으로 보기' }).click()
    await find('input').press('Escape')
    await page.locator('.preview__dialog:modal').waitFor({ state: 'detached' })
    await fill('다른')
    await count('li', 1)
    await click('다른 글')
    await click('수정')
    await fill('바뀐 제목')
    await click('저장')
    await click('목록')
    await click('바뀐 제목')
    await click('삭제')
    await count('li', 2)
  })

  await test('todo', async () => {
    await select('완료')
    await fill('새 업무', 'form input')
    await click('등록')
    await check('새 업무', 'ul')
    await find('li').filter({ hasText: '새 업무' }).locator('input').check()
    await select('미완료')
    await count('li', 1)
    await select('전체')
    await click('새 업무 삭제')
    await count('li', 2)
  })

  await test('shopping', async () => {
    await click('담기')
    await check('배송비 3,000원')
    await click('담기')
    await click('담기')
    await click('담기')
    assert.ok(await button('담기').isDisabled())
    await check('배송비 0원')
    await click('머그컵 수량 빼기')
    await click('머그컵 수량 빼기')
    await click('모의 주문')
    await check('21,000원 모의 주문 완료')
    await check('담은 상품이 없습니다')
  })

  await test('product-management', async () => {
    await fill(' m001 ', 'label:first-child input')
    await fill('연필', 'label:nth-child(2) input')
    await click('상품 등록')
    await check('같은 SKU')
    await fill('p2', 'label:first-child input')
    await click('상품 등록')
    await check('P2', 'tbody')
    await click('연필 재고 늘리기')
    await check('1개', 'tbody')
    await click('연필 재고 줄이기')
    assert.ok(await button('연필 재고 줄이기').isDisabled())
  })

  await test('membership', async () => {
    await fill('ADMIN')
    await count('article', 1)
    await click('활성 상태')
    await check('마지막 관리자')
    await select('편집자')
    assert.equal(await find('select').inputValue(), '관리자')
    await fill('writer')
    await select('관리자')
    await fill('admin')
    await click('활성 상태')
    await check('보류 상태')
  })

  await test('work-requests', async () => {
    await fill('점검')
    await click('접수')
    await check('점검', 'article:last-child')
    await click('처리 시작')
    await check('담당자를 먼저')
    await select('민호', 'article:first-of-type select')
    await click('처리 시작')
    await check('처리 중')
    assert.ok(await find('article:first-of-type option').first().isDisabled())
    await click('완료 처리')
    assert.ok(await button('완료됨').isDisabled())
  })

  await test('cms', async () => {
    await fill('게시물')
    await click('미리보기')
    await check('게시물', 'h2')
    await click('초안')
    await click('공개 버전 만들기')
    await click('초안')
    await fill('수정본')
    await click('공개')
    await check('게시물', 'h2')
    await click('공개 철회')
    await check('공개한 콘텐츠가 없습니다')
  })

  await test('operations-dashboard', async () => {
    await check('요청 44건')
    await select('지난 주', 'label:first-child select')
    await check('요청 33건')
    await check('완료 26건')
    await select('완료', 'label:last-of-type select')
    await check('수요일 · 11건')
    await check('화요일 · 9건')
  })

  for (const action of ['승인', '반려']) {
    await test('approval', async () => {
      await click('상신')
      await select('승인자')
      assert.ok(await button('반려').isDisabled())
      if (action === '반려') await fill('재검토', 'div > label input:not([readonly])')
      await click(action)
      await check('결재 상태: ' + action)
      await check(action === '승인' ? action : '반려: 재검토', 'ol')
    })
  }

  await test('reservations', async () => {
    const book = async () => {
      await fill('민호', 'label:last-of-type input')
      await click('예약')
    }
    await book()
    await book()
    await check('같은 공간과 시간')
    await count('li', 1)
    await find('li button').click()
    await count('li', 0)
    await book()
    await check('예약했습니다')
    await count('li', 1)
  })
}
chromium.launch({ channel: 'chrome' }).then(async browser => {
  try { await run(browser) } finally { await browser.close() }
})
