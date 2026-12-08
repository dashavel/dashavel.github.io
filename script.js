'use strict'

/* Ранний запуск (скрипт в <head>): тема и класс .js применяются до отрисовки,
   поэтому нет «вспышки» не той темы и скачка анимаций появления. */
const root = document.documentElement
root.classList.add('js')
// Защита от встраивания сайта в чужие страницы — на хостингах,
// где нельзя задать заголовок frame-ancestors (например, GitHub Pages)
if (window.top !== window.self) {
  try { window.top.location.replace(location.href) } catch { root.hidden = true }
}
try {
  const saved = localStorage.getItem('dv-theme')
  if (saved === 'light' || saved === 'dark') root.dataset.theme = saved
} catch {}

document.addEventListener('DOMContentLoaded', () => {
  const $ = (s, el = document) => el.querySelector(s)
  const $$ = (s, el = document) => [...el.querySelectorAll(s)]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const wide = matchMedia('(min-width: 1081px)')
  const wait = ms => new Promise(r => setTimeout(r, reduced.matches ? 0 : ms))

  /* ---------- Тема ---------- */
  const theme = $('#theme')
  theme.value = root.dataset.theme || 'auto'
  const setTheme = v => {
    if (v === 'auto') delete root.dataset.theme
    else root.dataset.theme = v
  }
  // Мягкий кроссфейд всей страницы (~0,4 с). Где View Transitions нет —
  // плавно перетекают цвета; при «меньше движения» — мгновенно.
  theme.addEventListener('change', () => {
    const v = theme.value
    try { localStorage.setItem('dv-theme', v) } catch {}
    if (reduced.matches) return setTheme(v)
    if (document.startViewTransition) {
      root.classList.add('theme-switching')
      const t = document.startViewTransition(() => setTheme(v))
      t.ready.catch(() => {}) // быстрое переключение подряд прерывает прошлый переход — это норма
      t.finished.finally(() => root.classList.remove('theme-switching'))
    } else {
      root.classList.add('theme-fade')
      setTheme(v)
      setTimeout(() => root.classList.remove('theme-fade'), 480)
    }
  })

  /* ---------- Блокировка прокрутки фона ---------- */
  let locks = 0
  const lock = on => {
    locks = Math.max(0, locks + (on ? 1 : -1))
    root.classList.toggle('is-locked', locks > 0)
  }

  /* ---------- Меню ---------- */
  const header = $('.site-header'), menu = $('#menu'), nav = $('#nav')
  let menuOpen = false
  function setMenu(open) {
    if (open === menuOpen) return
    menuOpen = open
    menu.setAttribute('aria-expanded', String(open))
    menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню')
    nav.classList.toggle('is-open', open)
    root.classList.toggle('is-menu', open)
    lock(open)
  }
  menu.addEventListener('click', () => setMenu(!menuOpen))
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false) })
  document.addEventListener('focusin', e => { if (menuOpen && !e.target.closest('.site-header')) setMenu(false) })
  wide.addEventListener('change', () => setMenu(false))

  /* ---------- Шапка при прокрутке и кнопка «наверх» ---------- */
  const up = $('#up'), ring = $('circle', up)
  let ticking = false
  function onScroll() {
    ticking = false
    const y = scrollY
    header.classList.toggle('is-scrolled', y > 8)
    up.classList.toggle('is-visible', y > innerHeight * 0.6)
    const max = Math.max(1, root.scrollHeight - innerHeight)
    ring.style.strokeDashoffset = String(100 - 100 * Math.min(1, y / max))
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll) } }, { passive: true })
  addEventListener('resize', onScroll, { passive: true })
  onScroll()
  $$('a[href="#top"]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault()
    scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' })
    $('.logo').focus({ preventScroll: true })
    history.replaceState(null, '', location.pathname)
  }))

  /* ---------- Контакты: собираются только в браузере ----------
     В HTML нет ни адреса, ни номера — примитивные парсеры их не увидят.
     Для человека — обычные кликабельные ссылки и кнопка «Копировать». */
  const rev = s => [...s].reverse().join('')
  const toast = $('#toast')
  let toastTimer
  function notify(text) {
    toast.textContent = text
    toast.classList.add('is-visible')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2200)
  }
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.className = 'skip'
      document.body.append(area)
      area.select()
      document.execCommand('copy')
      area.remove()
    }
    notify('Скопировано: ' + text)
  }
  function contact(kind, href, label, copyText) {
    const row = $(`[data-contact="${kind}"]`)
    const link = document.createElement('a')
    link.className = 'contacts__value'
    link.href = href
    link.textContent = label
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'copy'
    button.textContent = 'Копировать'
    button.setAttribute('aria-label', 'Скопировать: ' + label)
    button.addEventListener('click', () => copy(copyText))
    $('.contacts__value', row).replaceWith(link)
    row.append(button)
  }
  const digits = ['999', '905', '71', '36']
  contact('phone', 'tel:+7' + digits.join(''), `8 ${digits[0]} ${digits[1]}-${digits[2]}-${digits[3]}`, '+7' + digits.join(''))
  const mail = [rev('706vasad'), rev('moc.liamg')].join('@')
  contact('email', 'mailto:' + mail, mail, mail)

  /* ---------- Плавное появление блоков ---------- */
  const revealer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    let order = 0
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const el = entry.target
      revealer.unobserve(el)
      if (el.classList.contains('shot') && !reduced.matches) {
        el.style.transitionDelay = (order++ * 70) + 'ms'
        setTimeout(() => { el.style.transitionDelay = '' }, 1400)
      }
      el.classList.add('is-in')
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }) : null
  const reveal = el => {
    el.classList.add('reveal')
    if (revealer) revealer.observe(el)
    else el.classList.add('is-in')
  }
  $$('.reveal').forEach(reveal)

  /* ---------- Портфолио: фильтры и журнальная раскладка ---------- */
  const grid = $('#grid'), filters = $('#filters')
  const shots = $$('.shot', grid).map((el, i) => {
    const img = $('img', el)
    // Кадр для зума (отдельный GPU-слой) и журнальная подпись под снимком
    const frame = document.createElement('span')
    frame.className = 'shot__frame'
    el.insertBefore(frame, img)
    frame.append(img)
    const cap = document.createElement('span'), num = document.createElement('span'), title = document.createElement('span')
    cap.className = 'shot__cap'
    cap.setAttribute('aria-hidden', 'true')
    num.className = 'shot__num'
    num.textContent = String(i + 1).padStart(2, '0')
    title.textContent = el.dataset.caption || ''
    cap.append(num, title)
    el.append(cap)
    return { el, cat: el.dataset.cat, ratio: (+img.getAttribute('height') || 1) / (+img.getAttribute('width') || 1) }
  })
  let current = 'all', visible = shots, columnsCount = 0

  function layout() {
    columnsCount = wide.matches ? 3 : 2
    const columns = Array.from({ length: columnsCount }, () => {
      const col = document.createElement('div')
      col.className = 'grid__col'
      return col
    })
    // Каждый следующий кадр — в самую короткую колонку: ровный низ сетки.
    const heights = columns.map((_, i) => (i === 1 ? 0.12 : 0))
    visible.forEach(item => {
      const i = heights.indexOf(Math.min(...heights))
      columns[i].append(item.el)
      heights[i] += item.ratio
    })
    grid.replaceChildren(...columns)
  }

  async function applyFilter(name) {
    if (name === current) return
    current = name
    $$('button', filters).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === name)))
    grid.classList.add('is-switching')
    await wait(380)
    if (name !== current) return // пришёл более новый выбор — он и отрисует
    visible = shots.filter(s => name === 'all' || s.cat === name)
    visible.forEach(s => { s.el.classList.remove('is-in'); revealer?.unobserve(s.el) })
    layout()
    grid.classList.remove('is-switching')
    requestAnimationFrame(() => visible.forEach(s => reveal(s.el)))
  }

  filters.hidden = false
  filters.addEventListener('click', e => {
    const button = e.target.closest('button[data-filter]')
    if (button) applyFilter(button.dataset.filter)
  })
  layout()
  shots.forEach(s => reveal(s.el))
  wide.addEventListener('change', layout)

  /* ---------- Отзывы: карусель ----------
     Основа — нативная горизонтальная прокрутка со scroll-snap: свайп на телефоне,
     трекпад и клавиатура работают сами. Сверху — стрелки, перетаскивание мышью,
     счётчик, полоса прогресса и подсветка видимых карточек. */
  const track = $('#reviews-track')
  if (track) {
    const section = track.closest('.reviews')
    const viewport = $('.reviews__viewport', section)
    const cards = $$('.review', track)
    const nav = $('.reviews__nav', section), count = $('.reviews__count', section)
    const prev = $('.reviews__prev', section), next = $('.reviews__next', section)
    const bar = $('.reviews__bar span', section)
    const pad = n => String(n).padStart(2, '0')
    const smooth = () => (reduced.matches ? 'auto' : 'smooth')
    const step = () => cards[1].offsetLeft - cards[0].offsetLeft
    const indexNow = () => Math.round(track.scrollLeft / step())

    nav.hidden = false
    reveal(viewport)
    setTimeout(() => viewport.classList.add('is-settled'), 2000)

    function go(i) {
      const max = track.scrollWidth - track.clientWidth
      track.scrollTo({ left: Math.max(0, Math.min(max, i * step())), behavior: smooth() })
    }
    prev.addEventListener('click', () => go(indexNow() - 1))
    next.addEventListener('click', () => go(indexNow() + 1))

    let raf = 0
    function update() {
      raf = 0
      const max = track.scrollWidth - track.clientWidth
      const x = track.scrollLeft
      prev.disabled = x < 4
      next.disabled = x > max - 4
      const last = x > max - 4 ? cards.length : Math.min(cards.length, indexNow() + 1)
      count.textContent = pad(last) + ' / ' + pad(cards.length)
      const part = Math.min(1, track.clientWidth / track.scrollWidth)
      const w = bar.parentElement.clientWidth
      bar.style.width = (part * 100) + '%'
      bar.style.transform = 'translateX(' + (max > 0 ? (x / max) * w * (1 - part) : 0) + 'px)'
    }
    track.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update) }, { passive: true })
    addEventListener('resize', update, { passive: true })
    update()

    // Карточки, видные целиком, — яркие; выглядывающие из-за края — приглушены
    if ('IntersectionObserver' in window) {
      const seen = new IntersectionObserver(entries => {
        entries.forEach(e => e.target.classList.toggle('is-active', e.intersectionRatio > 0.9))
      }, { root: track, threshold: [0, 0.9, 1] })
      cards.forEach(c => seen.observe(c))
    } else cards.forEach(c => c.classList.add('is-active'))

    // Перетаскивание мышью (на сенсорных экранах работает обычный свайп)
    let drag = null
    track.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      drag = { x: e.clientX, left: track.scrollLeft, id: e.pointerId, moved: false }
    })
    track.addEventListener('pointermove', e => {
      if (!drag) return
      const dx = e.clientX - drag.x
      if (!drag.moved && Math.abs(dx) > 4) {
        drag.moved = true
        track.classList.add('is-drag')
        track.setPointerCapture(drag.id)
      }
      if (drag.moved) track.scrollLeft = drag.left - dx
    })
    const endDrag = () => {
      if (!drag) return
      const moved = drag.moved, dir = Math.sign(drag.left - track.scrollLeft)
      drag = null
      if (!moved) return
      // Доводим до ближайшей карточки в сторону движения, затем возвращаем snap
      const target = dir > 0 ? Math.ceil(track.scrollLeft / step() - 0.15) : Math.floor(track.scrollLeft / step() + 0.15)
      go(target)
      let done = false
      const release = () => { if (!done) { done = true; track.classList.remove('is-drag') } }
      track.addEventListener('scrollend', release, { once: true })
      setTimeout(release, 900)
    }
    track.addEventListener('pointerup', endDrag)
    track.addEventListener('pointercancel', endDrag)
    track.addEventListener('lostpointercapture', endDrag)
  }

  /* ---------- Лайтбокс ---------- */
  const box = $('#lightbox'), stage = $('.lightbox__stage', box)
  const counter = $('.lightbox__count', box), caption = $('.lightbox__caption', box)
  let index = 0, ticket = 0, busy = false, opener = null

  grid.addEventListener('click', e => {
    const link = e.target.closest('.shot')
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    opener = link
    open(visible.findIndex(s => s.el === link))
  })

  function preload(i) {
    const item = visible[(i + visible.length) % visible.length]
    if (item) new Image().src = item.el.getAttribute('href')
  }

  async function show(i) {
    const list = visible
    index = (i + list.length) % list.length
    const item = list[index], thumb = $('img', item.el), mine = ++ticket
    counter.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(list.length).padStart(2, '0')
    caption.textContent = item.el.dataset.caption || ''

    const img = new Image()
    img.alt = thumb.alt
    img.width = +thumb.getAttribute('width')
    img.height = +thumb.getAttribute('height')
    img.decoding = 'async'
    img.src = item.el.getAttribute('href') // путь подставляется только по клику
    try { await img.decode() } catch {
      if (mine !== ticket) return
      const p = document.createElement('p')
      p.textContent = 'Не удалось загрузить фотографию'
      stage.replaceChildren(p)
      return
    }
    if (mine !== ticket) return

    const old = $$('img', stage)
    stage.append(img)
    requestAnimationFrame(() => requestAnimationFrame(() => img.classList.add('is-shown')))
    old.forEach(o => o.classList.remove('is-shown'))
    $$('p', stage).forEach(p => p.remove())
    preload(index + 1); preload(index - 1)
    await wait(560)
    old.forEach(o => o.remove())
  }

  function open(i) {
    if (busy || i < 0) return
    lock(true)
    box.showModal()
    box.focus({ preventScroll: true }) // без рамки фокуса на крестике при открытии мышью
    requestAnimationFrame(() => box.classList.add('is-open'))
    show(i)
  }

  async function close() {
    if (busy || !box.open) return
    busy = true
    ticket++
    box.classList.remove('is-open')
    await wait(480)
    box.close()
    stage.replaceChildren()
    lock(false)
    opener?.focus({ preventScroll: true })
    busy = false
  }

  $('.lightbox__close', box).addEventListener('click', close)
  $('.lightbox__prev', box).addEventListener('click', () => show(index - 1))
  $('.lightbox__next', box).addEventListener('click', () => show(index + 1))
  box.addEventListener('cancel', e => { e.preventDefault(); close() })

  // Клик мимо фотографии закрывает просмотр; свайп листает.
  let touch = null, swiped = false
  box.addEventListener('pointerdown', () => { swiped = false })
  box.addEventListener('click', e => {
    if (swiped) return
    if (e.target === box || e.target === stage || e.target.closest('.lightbox__top, .lightbox__bottom') === e.target) close()
  })
  stage.addEventListener('touchstart', e => { touch = e.touches.length === 1 ? e.touches[0] : null }, { passive: true })
  stage.addEventListener('touchend', e => {
    if (!touch) return
    const t = e.changedTouches[0], dx = t.clientX - touch.clientX, dy = t.clientY - touch.clientY
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) { swiped = true; show(index + (dx < 0 ? 1 : -1)) }
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5) { swiped = true; close() }
    touch = null
  }, { passive: true })

  document.addEventListener('keydown', e => {
    if (box.open) {
      if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1) }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1) }
    } else if (e.key === 'Escape' && menuOpen) {
      setMenu(false)
      menu.focus()
    }
  })
})
