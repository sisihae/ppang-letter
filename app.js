const desserts = {
  cookie: {
    name: '두쫀쿠', cut: '반으로 가르기',
    flavors: {
      pistachio: { name: '피스타치오 쫀쿠', fullName: '피스타치오 두쫀쿠', asset: 'cookie', wrap: 'mint' },
      hazelnut: { name: '헤이즐넛 쫀쿠', fullName: '헤이즐넛 두쫀쿠', asset: 'cookie-hazelnut', wrap: 'lemon' },
      matcha: { name: '말차 쫀쿠', fullName: '말차 두쫀쿠', asset: 'cookie-matcha', wrap: 'mint' },
    },
  },
  roll: {
    name: '머랭롤', cut: '한 조각 썰기',
    flavors: {
      strawberry: { name: '딸기 머랭롤', asset: 'roll', wrap: 'pink' },
      blueberry: { name: '블루베리 머랭롤', asset: 'roll-blueberry', wrap: 'lilac' },
      lemon: { name: '레몬 머랭롤', asset: 'roll-lemon', wrap: 'lemon' },
    },
  },
  cake: {
    name: '버터떡', cut: '반으로 쪼개기',
    flavors: {
      classic: { name: '오리지널 버터떡', asset: 'cake', wrap: 'lemon' },
      chocolate: { name: '초코 버터떡', asset: 'cake-chocolate', wrap: 'pink' },
      churros: { name: '츄러스 버터떡', asset: 'cake-churros', wrap: 'lemon' },
    },
  },
  fruit: {
    name: '과일 찹쌀떡', cut: '반으로 가르기',
    flavors: {
      strawberry: { name: '생딸기 요거트', fullName: '생딸기 요거트 찹쌀떡', asset: 'fruit-strawberry', wrap: 'pink' },
      muscat: { name: '샤인머스캣 요거트', fullName: '샤인머스캣 요거트 찹쌀떡', asset: 'fruit-muscat', wrap: 'mint' },
      mandarin: { name: '통귤 찹쌀떡', asset: 'fruit-mandarin', wrap: 'lemon' },
    },
  },
};
const wrapColors = {
  pink: '로즈 핑크',
  mint: '파우더 블루',
  lemon: '크림 옐로',
  lilac: '펄 라일락',
};
const wrapPatterns = {
  plain: '패턴 없음',
  dots: '도트',
  stripes: '스트라이프',
  gingham: '깅엄 체크',
  heart: '하트',
  star: '별',
};
const legacyToppingCounts = { plain: 0, heart: 3, stars: 5, sugar: 8 };
const toppingPositions = {
  cookie: [[34, 37], [62, 29], [63, 56], [43, 57], [50, 42], [27, 51], [73, 42], [43, 27]],
  roll: [[38, 45], [65, 29], [64, 49], [50, 56], [53, 37], [75, 40], [31, 51], [70, 56]],
  cake: [[31, 43], [61, 28], [62, 54], [42, 56], [47, 37], [75, 40], [28, 52], [73, 51]],
};
const sample = {
  dessert: 'cookie', flavor: 'pistachio', wrap: 'pink', to: '베이비',
  body: '오늘도 너랑 맛있는 거 먹고 싶어.\n우리 다음엔 어디 갈까?', from: '디저트헌터',
};
const draft = {
  dessert: 'cookie', flavor: 'pistachio', to: '', body: '', from: '',
};
const app = document.querySelector('#app');
const encoder = new TextEncoder();
let sharing;
let copyToastTimer;

function defaultFlavor(dessert) {
  return Object.keys(desserts[dessert].flavors)[0];
}

function selectedFlavor(letter) {
  return desserts[letter.dessert].flavors[letter.flavor];
}

function wrapColor(letter) {
  return letter.wrap ?? selectedFlavor(letter).wrap;
}

function dessertImage(flavor, cut = false) {
  return `./assets/${flavor.asset}${cut ? '-cut' : ''}.webp?art=hand-painted`;
}

function encode(letter) {
  const bytes = encoder.encode(JSON.stringify(letter));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function decode(value) {
  if (value.length > 2500 || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
  try {
    const binary = atob(value.replaceAll('-', '+').replaceAll('_', '/'));
    const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
    const letter = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!letter || !Object.hasOwn(desserts, letter.dessert)) return null;
    for (const [field, max] of Object.entries({ to: 18, from: 18, body: 280 })) {
      if (typeof letter[field] !== 'string' || letter[field].length > max) return null;
    }
    if (!letter.body.trim()) return null;

    const { dessert, flavor, to, from, body, wrap, pattern, topping } = letter;
    if (Object.hasOwn(desserts[dessert].flavors, flavor)
      && (!Object.hasOwn(letter, 'wrap') || Object.hasOwn(wrapColors, wrap))
      && (!Object.hasOwn(letter, 'pattern') || (typeof pattern === 'string' && Object.hasOwn(wrapPatterns, pattern)))) {
      return { dessert, flavor, to, from, body, wrap, pattern };
    }
    // Older shared links carry a wrapping and topping choice in place of a flavor.
    if (!Object.hasOwn(letter, 'flavor') && Object.hasOwn(toppingPositions, dessert)
      && Object.hasOwn(wrapColors, wrap) && Object.hasOwn(legacyToppingCounts, topping)) {
      return { dessert, flavor: defaultFlavor(dessert), to, from, body, wrap, topping };
    }
    return null;
  } catch {
    return null;
  }
}

function linkFor(letter) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set('v', '2');
  url.hash = 'letter=' + encode(letter);
  return url.href;
}

function shareMessage({ from, to }) {
  if (from && to) return `${from}님이 ${to}님에게 편지를 보냈어요!`;
  if (from) return `${from}님이 편지를 보냈어요!`;
  if (to) return `${to}님에게 빵편지가 도착했어요!`;
  return '빵편지가 도착했어요!';
}

function scatterToppings(letter) {
  const count = legacyToppingCounts[letter.topping];
  if (!count) return '';
  const pieces = toppingPositions[letter.dessert].slice(0, count).map(([x, y]) =>
    `<img src="./assets/topping-${letter.topping}.webp" style="left:${x}%;top:${y}%" alt="" draggable="false">`
  ).join('');
  return `<span class="toppings" data-top="${letter.topping}" aria-hidden="true">${pieces}</span>`;
}

function parcel() {
  return `<span class="parcel" aria-hidden="true">
    <span class="parcel-panel parcel-left"></span>
    <span class="parcel-panel parcel-right"></span>
    <span class="parcel-top"></span>
    <span class="parcel-twine"><img class="parcel-bow" src="./assets/parcel-bow.webp" alt="" draggable="false"></span>
  </span>`;
}

function parcelScene(letter) {
  return `<span class="postcard parcel-scene" data-wrap="${wrapColor(letter)}" data-pattern="${letter.pattern ?? 'plain'}"
    role="img" aria-label="포장된 빵편지 꾸러미">${parcel()}</span>`;
}

function postcard(letter, { cut = false, folded = false, guide = false, opening = false } = {}) {
  const flavor = selectedFlavor(letter);
  const canUnfold = folded === 'openable';
  const seal = '<span aria-hidden="true">♥</span>';
  return `<span class="postcard ${canUnfold ? 'cut-open' : ''} ${opening ? 'parcel-opening' : ''}"
    data-wrap="${wrapColor(letter)}" data-pattern="${letter.pattern ?? 'plain'}">
    <img class="dessert" src="${dessertImage(flavor, cut)}"
      alt="${cut ? '잘라놓은 ' : ''}${flavor.name}" draggable="false">
    ${cut ? '' : scatterToppings(letter)}
    ${guide ? '<span class="cut-guide" aria-hidden="true"></span>' : ''}
    ${folded === 'preview' ? `<span class="folded" role="img" aria-label="접힌 편지">${seal}</span>` : ''}
    ${canUnfold ? `<button type="button" class="folded" aria-label="접힌 편지 꺼내기">${seal}</button>` : ''}
    ${opening || canUnfold ? `<span class="dessert-tag">${flavor.fullName ?? flavor.name}</span>` : ''}
    ${opening ? parcel() : ''}
  </span>`;
}

function show(content) {
  app.innerHTML = content;
  const title = app.querySelector('h1, h2');
  title.tabIndex = -1;
  title.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function steps(number, label) {
  const bars = [1, 2, 3].map(step => `<i class="${step <= number ? 'active' : ''}"></i>`).join('');
  return `<div class="steps" aria-hidden="true">${bars}</div><p class="eyebrow">${number} / 3 · ${label}</p>`;
}

function home() {
  show(`<section class="home">
    <h1>세상에서 제일<br><em>달콤한 편지</em></h1>
    <p class="lede">좋아하는 디저트 안에 마음을 숨겨 보내요.</p>
    ${postcard(sample, { cut: true, folded: 'preview' })}
    <div class="actions"><button class="action" data-go="choose">내 빵편지 만들기</button>
    <button class="text-button" data-go="demo">샘플 편지 열어보기</button></div>
  </section>`);
}

function stepNav(back, next) {
  return `<nav class="step-nav" aria-label="편지 만들기 단계 이동">
    <button class="step-back" type="button" data-go="${back}"><span aria-hidden="true">←</span> 뒤로가기</button>
    <button class="action" ${next ? `type="button" data-go="${next}"` : 'type="submit"'}>
      다음으로 <span aria-hidden="true">→</span>
    </button>
  </nav>`;
}

function choose() {
  const choices = Object.entries(desserts).map(([key, item]) => `
    <button class="choice" type="button" data-pick="dessert" data-value="${key}" aria-pressed="${draft.dessert === key}">
      <img src="${dessertImage(item.flavors[defaultFlavor(key)], true)}" alt="">
      <strong>${item.name}</strong>
      <span class="radio" aria-hidden="true">${draft.dessert === key ? '●' : '○'}</span>
    </button>`).join('');
  show(`<section>${steps(1, '디저트 고르기')}<h2>어떤 디저트를 보낼까요?</h2>
    <div class="choices">${choices}</div>
    ${stepNav('home', 'flavors')}
  </section>`);
}

function chooseFlavor() {
  const dessert = desserts[draft.dessert];
  const choices = Object.entries(dessert.flavors).map(([key, flavor]) => `
    <button class="flavor" type="button" data-pick="flavor" data-value="${key}" aria-pressed="${draft.flavor === key}">
      <img src="${dessertImage(flavor, true)}" alt="">
      <span>${flavor.name}</span>
    </button>`).join('');
  const colors = Object.entries(wrapColors).map(([key, label]) => `
    <button class="wrap-choice" type="button" data-pick="wrap" data-value="${key}"
      data-wrap="${key}" aria-pressed="${wrapColor(draft) === key}">
      <span class="wrap-dot" aria-hidden="true"></span>${label}
    </button>`).join('');
  const patterns = Object.entries(wrapPatterns).map(([key, label]) => `
    <button class="wrap-choice" type="button" data-pick="pattern" data-value="${key}"
      data-pattern="${key}" aria-pressed="${(draft.pattern ?? 'plain') === key}">
      <span class="pattern-swatch" aria-hidden="true"></span>${label}
    </button>`).join('');
  show(`<section>${steps(2, '맛과 포장지 고르기')}<h2>${dessert.name}, 어떤 맛으로?</h2>
    <div id="dessert-preview">${postcard(draft, { cut: true })}</div>
    <div class="flavor-choices" role="group" aria-label="맛 선택">${choices}</div>
    <fieldset class="wrap-choices"><legend>포장지 색</legend>
      <div>${colors}</div>
    </fieldset>
    <fieldset class="wrap-choices"><legend>포장지 패턴</legend>
      <div>${patterns}</div>
    </fieldset>
    ${stepNav('choose', 'write')}
  </section>`);
}

function write() {
  show(`<section>${steps(3, '편지 쓰기')}<h2>디저트 속에 숨길 편지</h2>
    <form class="form">
      <label>받는 사람 <input name="to" maxlength="18" placeholder="친구 이름 (선택)"></label>
      <label>편지 내용 <textarea name="body" maxlength="280" required placeholder="친구에게 전하고 싶었던 마음을 적어보세요."></textarea></label>
      <output class="counter" id="counter" for="body"></output>
      <label>보내는 사람 <input name="from" maxlength="18" placeholder="내 이름 (선택)"></label>
      ${stepNav('flavors')}
    </form>
  </section>`);
  const form = app.querySelector('form');
  const body = form.elements.body;
  body.id = 'body';
  for (const field of ['to', 'body', 'from']) form.elements[field].value = draft[field];
  const count = () => {
    body.setCustomValidity('');
    document.querySelector('#counter').textContent = body.value.length + ' / 280';
  };
  count();
  form.addEventListener('input', event => {
    draft[event.target.name] = event.target.value;
    count();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!body.value.trim()) {
      body.setCustomValidity('편지 내용을 적어주세요.');
      body.reportValidity();
      return;
    }
    sharing = { ...draft, to: draft.to.trim(), from: draft.from.trim(), body: draft.body.trim() };
    share();
  });
}

function share() {
  show(`<section><h2>빵편지가 완성됐어요!</h2>
    <p class="lede">친구가 링크를 열면 디저트 속 편지를 꺼낼 수 있어요.</p>
    ${parcelScene(sharing)}
    <div class="actions">
      <button class="action" data-go="copy">공유 링크 복사</button>
      <button class="text-button" data-go="preview">받는 화면 미리 보기</button>
      <button class="text-button" data-go="write">편지 수정하기</button>
    </div>
    <p class="status" role="status" id="status"></p>
    <textarea class="share-url" rows="3" wrap="off" aria-label="공유 메시지" readonly hidden></textarea>
  </section>`);
}

async function copy() {
  const field = app.querySelector('.share-url');
  const status = app.querySelector('#status');
  field.value = `[빵편지🍰] ${shareMessage(sharing)}\n\n${linkFor(sharing)}`;
  try {
    if (!navigator.clipboard) throw new Error('clipboard');
    await navigator.clipboard.writeText(field.value);
  } catch {
    if (!status.isConnected) return;
    clearTimeout(copyToastTimer);
    status.classList.remove('toast');
    field.hidden = false;
    field.focus();
    field.select();
    status.textContent = '아래 메시지를 길게 눌러 복사해 주세요.';
    return;
  }
  if (!status.isConnected) return;
  clearTimeout(copyToastTimer);
  field.hidden = true;
  status.classList.add('toast');
  status.textContent = '링크 복사 완료';
  copyToastTimer = setTimeout(() => {
    status.textContent = '';
    status.classList.remove('toast');
  }, 2200);
}

function receive(letter, mode, stage = 'packaged') {
  const modeLabel = mode ? `<p class="eyebrow">${mode === 'preview' ? '미리 보기' : '샘플 편지'}</p>` : '';
  const back = mode ? `<button class="text-button" data-go="${mode === 'preview' ? 'share' : 'home'}">
    ${mode === 'preview' ? '공유 화면으로' : '처음으로'}</button>` : '';
  if (stage === 'packaged') {
    show(`<section>
      ${modeLabel}
      <h2>빵편지가 도착했어요!</h2>
      <p class="lede" id="receive-note"></p>
      <button type="button" class="parcel-button" aria-label="포장지 펼치기">
        ${parcelScene(letter)}
      </button>
      ${back ? `<div class="actions">${back}</div>` : ''}
    </section>`);
    app.querySelector('#receive-note').textContent = (letter.to ? letter.to + '님, ' : '') + '탭하여 포장을 열어보세요';
    app.querySelector('.parcel-button').addEventListener('click', () => receive(letter, mode, 'dessert'));
    return;
  }
  if (stage === 'open') {
    show(`<section>
      ${modeLabel}
      <h2>디저트 속에 숨겨둔 편지</h2>
      <article class="letter-paper"><p class="to"></p><p class="body"></p><p class="from"></p></article>
      <div class="actions"><a class="action" href="./">나도 빵편지 만들기</a>${back}</div>
    </section>`);
    app.querySelector('.to').textContent = letter.to ? 'To. ' + letter.to : '';
    app.querySelector('.body').textContent = letter.body;
    app.querySelector('.from').textContent = letter.from ? 'From. ' + letter.from : '';
    return;
  }

  const revealed = stage === 'dessert';
  const flavor = selectedFlavor(letter);
  const name = flavor.fullName ?? flavor.name;
  const subjectParticle = (name.charCodeAt(name.length - 1) - 0xac00) % 28 ? '이' : '가';
  const title = revealed ? name + subjectParticle + ' 나왔어요!' : '안에 편지가 들어 있어요';
  const board = postcard(letter, {
    cut: !revealed, folded: revealed ? false : 'openable', guide: revealed, opening: revealed,
  });
  const cut = desserts[letter.dessert].cut;
  const control = revealed
    ? `<button type="button" class="cut-button" aria-label="${cut}">${board}</button>`
    : board;
  show(`<section>
    ${modeLabel}
    <h2>${title}</h2>
    <p class="lede" id="receive-note"></p>
    ${control}
    ${back ? `<div class="actions">${back}</div>` : ''}
  </section>`);
  const cutPrompt = letter.dessert === 'roll' ? '한 조각 썰어보세요' : '반으로 갈라보세요';
  app.querySelector('#receive-note').textContent = revealed ? '탭하여 ' + cutPrompt : '탭하여 펼쳐보세요';
  const target = app.querySelector('.cut-button');
  const advance = () => receive(letter, mode, 'cut');
  if (target) {
    const cutImage = new Image();
    cutImage.src = dessertImage(selectedFlavor(letter), true);
    target.addEventListener('click', advance);
    let start;
    target.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      start = event.clientX;
      target.classList.add('holding');
      target.setPointerCapture(event.pointerId);
    });
    target.addEventListener('pointermove', event => {
      if (start !== undefined && Math.abs(event.clientX - start) > 36) {
        start = undefined;
        advance();
      }
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      target.addEventListener(event, () => {
        start = undefined;
        target.classList.remove('holding');
      });
    }
  }
  app.querySelector('.folded')?.addEventListener('click', () => receive(letter, mode, 'open'));
}

app.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { pick, value, go } = button.dataset;
  if (pick) {
    if (pick === 'dessert' && draft.dessert !== value) draft.flavor = defaultFlavor(value);
    draft[pick] = value;
    app.querySelectorAll(`[data-pick="${pick}"]`).forEach(option => {
      const selected = option.dataset.value === value;
      option.setAttribute('aria-pressed', selected);
      const dot = option.querySelector('.radio');
      if (dot) dot.textContent = selected ? '●' : '○';
    });
    const preview = app.querySelector('#dessert-preview');
    if (preview) {
      preview.innerHTML = postcard(draft, { cut: true });
      if (pick === 'flavor') {
        const color = wrapColor(draft);
        app.querySelectorAll('[data-pick="wrap"]').forEach(option => {
          option.setAttribute('aria-pressed', option.dataset.value === color);
        });
      }
    }
    return;
  }
  switch (go) {
    case 'home': home(); break;
    case 'choose': choose(); break;
    case 'flavors': chooseFlavor(); break;
    case 'write': write(); break;
    case 'share': share(); break;
    case 'demo': receive(sample, 'demo'); break;
    case 'preview': receive(sharing, 'preview'); break;
    case 'copy': copy(); break;
  }
});

function route() {
  if (!location.hash.startsWith('#letter=')) {
    home();
    return;
  }
  const letter = decode(location.hash.slice('#letter='.length));
  if (letter) receive(letter);
  else show(`<section><h2>편지 링크를 열 수 없어요</h2>
    <p class="lede">보내는 사람에게 전체 링크를 다시 받아주세요.</p>
    <div class="actions"><a class="action" href="./">빵편지 처음으로</a></div></section>`);
}

window.addEventListener('hashchange', route);
route();
