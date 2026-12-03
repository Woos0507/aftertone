'use strict';

const categories = ['대화', '음악', '사진', '릴리즈'];
const starterPosts = [
  { category: '대화', author: 'Aftertone', body: '오늘 어떤 곡을 듣고 있나요? 함께 듣고 싶은 음악이나 공연 이야기를 남겨 주세요.', sample: true },
  { category: '음악', author: 'Aftertone', body: 'YouTube, Spotify, SoundCloud 등에서 듣던 곡을 플레이리스트에 모아 보세요.', sample: true },
];
const select = (selector) => document.querySelector(selector);
function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}
function load(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : fallback;
  } catch {
    return fallback;
  }
}
function save(key, data, form) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    if (form) form.querySelector('.error').textContent = '';
    return true;
  } catch {
    if (form) form.querySelector('.error').textContent = '저장할 수 없습니다. 브라우저의 저장 설정을 확인해 주세요.';
    return false;
  }
}
function webUrl(value) {
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol)) throw new TypeError('HTTP 또는 HTTPS 링크를 입력해 주세요.');
  return url.href;
}
function link(label, href) {
  const anchor = element('a', label, 'track-link');
  try {
    anchor.href = webUrl(href);
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
  } catch {
    anchor.removeAttribute('href');
  }
  return anchor;
}

let posts = load('aftertone-posts', starterPosts);
let tracks = load('aftertone-tracks', []);
let category = '전체';
const categoriesControl = select('.filters');
for (const name of ['전체', ...categories]) {
  const button = element('button', name);
  button.type = 'button';
  button.addEventListener('click', () => {
    category = name;
    renderPosts();
  });
  categoriesControl.append(button);
  if (name !== '전체') select('#post-form select').append(new Option(name, name));
}
function renderPosts() {
  for (const button of categoriesControl.children) {
    button.setAttribute('aria-pressed', String(button.textContent === category));
  }
  const feed = select('#entries');
  feed.replaceChildren();
  const visible = posts.filter((post) => category === '전체' || post.category === category);
  if (!visible.length) feed.append(element('p', '이 분류에 아직 게시물이 없어요.', 'empty'));
  for (const post of visible) {
    const article = document.createElement('article');
    const marker = post.sample ? ' · 예시' : '';
    article.append(element('div', `${post.category} · ${post.author}${marker}`, 'meta'), element('p', post.body));
    if (post.url) article.append(link('첨부 링크 열기', post.url));
    feed.append(article);
  }
}
function renderTracks() {
  select('#count').textContent = `${tracks.length}곡`;
  const list = select('#tracks');
  list.replaceChildren();
  if (!tracks.length) {
    const item = element('li', '저장한 곡이 없어요.', 'empty');
    item.style.listStyle = 'none';
    list.append(item);
  }
  tracks.forEach((track, index) => {
    const item = document.createElement('li');
    const row = element('div', '', 'track');
    const button = element('button', '삭제', 'remove');
    button.setAttribute('aria-label', `${track.title} 삭제`);
    button.addEventListener('click', () => {
      const next = tracks.filter((_, position) => position !== index);
      if (!save('aftertone-tracks', next)) {
        select('#count').textContent = '삭제를 저장하지 못했습니다.';
        return;
      }
      tracks = next;
      renderTracks();
      (list.querySelectorAll('button')[index] || list.querySelector('button') || select('#playlist summary')).focus();
    });
    row.append(link(track.title, track.url), button);
    item.append(row);
    list.append(item);
  });
}
for (const form of document.forms) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
    try {
      if (data.url) data.url = webUrl(data.url);
      if (form.id === 'post-form') {
        if (!data.body) throw new TypeError('게시물 내용을 입력해 주세요.');
        const next = [{ ...data, author: data.author || '익명' }, ...posts];
        if (!save('aftertone-posts', next, form)) return;
        posts = next;
        category = data.category;
        renderPosts();
      } else {
        if (!data.title) throw new TypeError('곡 제목을 입력해 주세요.');
        const next = [...tracks, data];
        if (!save('aftertone-tracks', next, form)) return;
        tracks = next;
        renderTracks();
      }
      form.reset();
      form.closest('details').open = false;
      form.closest('details').querySelector('summary').focus();
    } catch (error) {
      form.querySelector('.error').textContent = error.message;
    }
  });
}
renderPosts();
renderTracks();

const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
function updateClock() {
  select('#clock').textContent = time.format(new Date()) + ' KST';
}
updateClock();
setInterval(updateClock, 1000);

const canvas = select('canvas');
const context = canvas.getContext('2d');
function drawWave() {
  const { clientWidth: width, clientHeight: height } = canvas;
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  context.scale(scale, scale);
  const center = width < 650 ? 0.82 : 0.73;
  for (let line = 0; line < 46; line++) {
    context.beginPath();
    for (let x = 0; x <= width; x += 3) {
      const t = x / width;
      const envelope = Math.exp(-Math.pow((t - center) * 4.8, 2));
      const wave = Math.sin(t * 24 + line * 0.105) + Math.sin(t * 51 - line * 0.13) * 0.37;
      const y = height * (0.49 + (line - 23) * 0.005) + wave * envelope * height * 0.25;
      if (x === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.strokeStyle = width < 650 ? 'rgba(204,255,101,.16)' : 'rgba(204,255,101,.28)';
    context.stroke();
  }
}
if (context) new ResizeObserver(drawWave).observe(canvas);
