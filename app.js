// ---------- helpers ----------
async function loadJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`failed to load ${path}`);
  return res.json();
}

function el(tag, props = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') n.className = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(n.style, v);
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null) n.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c == null) continue;
    n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return n;
}

// {{token}} -> wrap token in <strong>; pass classMap to override per-token classes
function highlight(text, classMap = {}) {
  return text.replace(/\{\{(.+?)\}\}/g, (_, t) => {
    const cls = classMap[t] || '';
    return cls ? `<strong class="${cls}">${t}</strong>` : `<strong>${t}</strong>`;
  });
}

const LINK_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 0 1 0 10h-2"/><line x1="8" y1="12" x2="16" y2="12"/></svg>`;

function makeLink(l) {
  const a = el('a', { class: 'link', href: l.url, target: '_blank', rel: 'noopener' });
  a.innerHTML = LINK_ICON_SVG;
  a.appendChild(document.createTextNode(l.label));
  return a;
}

// ---------- intro ----------
function renderIntro(header, contact, skills) {
  const root = document.getElementById('intro');

  root.appendChild(el('img', { class: 'hello-img', src: header.hello, alt: 'Hello' }));
  root.appendChild(el('div', { class: 'intro-name' }, header.name));

  const midSet = new Set(['Mobile', 'IoT']);
  const classMap = {};
  for (const t of header.emphasis) classMap[t] = midSet.has(t) ? 'mid' : '';
  root.appendChild(el('div', { class: 'intro-desc', html: highlight(header.description, classMap) }));

  root.appendChild(renderCodeCard('info', contact.keyword,
    contact.fields.map(f => ({ lhs: f.key + ':', rhs: f.value }))));
  root.appendChild(renderCodeCard('skills', skills.keyword,
    skills.entries.map(e => ({ lhs: e.name, rhs: '.' + e.level }))));
}

function renderCodeCard(variant, keyword, rows) {
  const card = el('div', { class: `code-card ${variant}` });
  card.appendChild(el('div', {},
    el('span', { class: 'kw' }, keyword + ' '),
    el('span', { class: 'br' }, '{')
  ));
  for (const r of rows) {
    card.appendChild(el('div', { class: 'row' },
      el('span', { class: 'lhs' }, '    ' + r.lhs),
      el('span', { class: 'val' }, r.rhs)
    ));
  }
  card.appendChild(el('div', { class: 'br' }, '};'));
  return card;
}

// ---------- experience layout (dynamic, alternating sides) ----------
const FIRST_CARD_TOP = 174;
const CARD_STEP = 260;
const EXPERIENCE_TOP = 856;
const PROJECTS_HEIGHT = 932;
const PAGE_BOTTOM_PAD = 260;
const SECTION_BOTTOM_PAD = 100;

function renderExperience(exp) {
  const root = document.getElementById('experience');
  root.appendChild(el('div', { class: 'section-title' }, 'Experience'));
  const tlLine = el('div', { class: 'timeline-line' });
  root.appendChild(tlLine);

  const allJobs = [...exp.current, ...exp.history];

  const entries = allJobs.map((job, i) => {
    const side = i % 2 === 0 ? 'left' : 'right';
    const card = renderJobCard(job, side);
    root.appendChild(card);
    return { job, side, card };
  });

  const heights = entries.map(e => e.card.offsetHeight);
  const step = Math.max(CARD_STEP, Math.ceil((Math.max(...heights) + 100) / 2));
  const tops = entries.map((_, i) => FIRST_CARD_TOP + i * step);
  const bottoms = tops.map((t, i) => t + heights[i]);
  const n = entries.length;

  const dotYs = entries.map((_, i) => {
    if (i === 0) return (tops[0] + tops[1]) / 2;
    if (i === n - 1) return (bottoms[n - 2] + bottoms[n - 1]) / 2;
    if (i >= 1 && i + 1 < n) return (bottoms[i - 1] + tops[i + 1]) / 2;
    return (tops[i] + bottoms[i]) / 2;
  });

  let lastBottom = FIRST_CARD_TOP;
  entries.forEach((e, i) => {
    e.card.style.top = tops[i] + 'px';
    root.appendChild(renderTimelineMark(e.job, e.side, dotYs[i]));
    lastBottom = Math.max(lastBottom, bottoms[i]);
  });

  const expHeight = lastBottom + SECTION_BOTTOM_PAD;
  root.style.height = expHeight + 'px';

  tlLine.style.top = dotYs[0] + 'px';
  tlLine.style.height = Math.max(0, dotYs[n - 1] - dotYs[0]) + 'px';

  const projects = document.getElementById('projects');
  projects.style.top = (EXPERIENCE_TOP + expHeight) + 'px';

  const projectsTop = EXPERIENCE_TOP + expHeight;
  const pageHeight = projectsTop + PROJECTS_HEIGHT + PAGE_BOTTOM_PAD;
  const page = document.querySelector('.page');
  page.style.height = pageHeight + 'px';

  const bgMid = document.querySelector('.bg--mid');
  if (bgMid) bgMid.style.top = (projectsTop + 276) + 'px';
}

function renderJobCard(job, side) {
  const d = job.details;
  const left = side === 'left' ? 124 : 850;
  const card = el('div', {
    class: 'job-card',
    style: { left: left + 'px', width: '476px' }
  });

  card.appendChild(el('div', { class: 'badge ' + (d.isFulltime ? 'full' : 'part') }, d.isFulltime ? 'Full-time' : 'Part-time'));
  card.appendChild(el('div', { class: 'position' }, d.position));
  card.appendChild(el('div', { class: 'level' }, d.level));
  card.appendChild(el('div', { class: 'company' }, d.company));
  card.appendChild(el('div', { class: 'desc', html: highlight(d.description) }));

  if (d.links && d.links.length) {
    const links = el('div', { class: 'links' });
    for (const l of d.links) links.appendChild(makeLink(l));
    card.appendChild(links);
  }

  const chips = el('div', { class: 'chips' });
  for (const s of d.skills) chips.appendChild(el('div', { class: 'chip' }, s));
  card.appendChild(chips);

  return card;
}

function renderTimelineMark(job, side, dotY) {
  const wrap = el('div', { style: { position: 'absolute', left: '0', top: dotY + 'px', width: '1440px', height: '0' } });

  wrap.appendChild(el('div', { class: 'dot', style: { left: '710px', top: '-12px' } }));

  const datesEl = el('div', { class: 'dates' },
    el('span', { class: 'start' }, job.starting),
    el('span', { class: 'end' }, job.ending)
  );

  const DATES_W = 96;
  const DATES_GAP = 18;
  const dotLeft = 710, dotW = 25;
  if (side === 'left') {
    Object.assign(datesEl.style, { left: (dotLeft + dotW + DATES_GAP) + 'px', top: '-25px', textAlign: 'left', width: DATES_W + 'px' });
  } else {
    Object.assign(datesEl.style, { left: (dotLeft - DATES_GAP - DATES_W) + 'px', top: '-25px', textAlign: 'right', width: DATES_W + 'px' });
  }
  wrap.appendChild(datesEl);

  return wrap;
}

// ---------- projects ----------
function renderProjects(projects) {
  const root = document.getElementById('projects');
  root.appendChild(el('div', { class: 'section-title' }, 'Personal projects'));
  root.appendChild(el('div', { class: 'iphones' }));

  const positions = [
    { top: 174, height: 353 },
    { top: 610, height: 301 },
  ];

  projects.items.forEach((p, i) => {
    const pos = positions[i];
    const card = el('div', {
      class: 'job-card',
      style: { left: '135px', top: pos.top + 'px', width: '476px' }
    });
    card.appendChild(el('div', { class: 'badge ' + (p.tagStyle || 'violet') }, p.tag));
    card.appendChild(el('div', { class: 'position' }, p.name));
    card.appendChild(el('div', { class: 'desc', html: highlight(p.description) }));

    if (p.links && p.links.length) {
      const links = el('div', { class: 'links' });
      for (const l of p.links) links.appendChild(makeLink(l));
      card.appendChild(links);
    }

    const chips = el('div', { class: 'chips' });
    for (const s of p.skills) chips.appendChild(el('div', { class: 'chip' }, s));
    card.appendChild(chips);

    root.appendChild(card);
  });
}

// ---------- main ----------
(async () => {
  const [header, contact, skills, experience, projects] = await Promise.all([
    loadJSON('data/header.json'),
    loadJSON('data/contact.json'),
    loadJSON('data/skills.json'),
    loadJSON('data/experience.json'),
    loadJSON('data/projects.json'),
  ]);

  renderIntro(header, contact, skills);
  renderExperience(experience);
  renderProjects(projects);

  document.getElementById('dl-graphical').addEventListener('click', async (e) => {
    e.preventDefault();
    await exportGraphicalPdf();
  });
  document.getElementById('dl-simple').addEventListener('click', async (e) => {
    e.preventDefault();
    await exportSimplePdf({ contact, experience, projects, skills });
  });
})();

// ---------- pdf exports ----------
function stripTokens(s) { return s.replace(/\{\{(.+?)\}\}/g, '$1'); }

async function exportGraphicalPdf() {
  const PAGE_H = document.querySelector('.page').offsetHeight;
  const actions = document.querySelector('.actions');
  const page = document.querySelector('.page');
  const tl = document.querySelector('.timeline-line');
  actions.style.visibility = 'hidden';
  const prevPageBg = page.style.background;
  const prevTlHtml = tl ? tl.outerHTML : null;
  page.style.background = 'radial-gradient(ellipse at top right, #111A37 0%, #0E1322 100%)';
  if (tl) {
    const h = tl.offsetHeight;
    const dashes = [];
    for (let y = 0; y < h; y += 40) {
      const dashH = Math.min(20, h - y);
      dashes.push(`<div style="position:absolute;left:0;top:${y}px;width:4px;height:${dashH}px;background:#252F4B;opacity:0.5"></div>`);
    }
    tl.style.background = 'none';
    tl.style.webkitMaskImage = 'none';
    tl.style.maskImage = 'none';
    tl.innerHTML = dashes.join('');
  }
  const canvas = await html2canvas(page, {
    backgroundColor: '#0E1322',
    width: 1440, height: PAGE_H,
    windowWidth: 1440, windowHeight: PAGE_H,
    scale: 2,
    useCORS: true,
  });
  page.style.background = prevPageBg;
  if (tl && prevTlHtml) {
    const tpl = document.createElement('template');
    tpl.innerHTML = prevTlHtml.trim();
    tl.replaceWith(tpl.content.firstChild);
  }
  actions.style.visibility = '';
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ unit: 'px', format: [1440, PAGE_H], orientation: 'portrait', hotfixes: ['px_scaling'] });
  pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 1440, PAGE_H, undefined, 'FAST');

  const pageRect = page.getBoundingClientRect();
  for (const a of page.querySelectorAll('a[href]')) {
    const url = a.getAttribute('href');
    if (!url || url === '#') continue;
    const r = a.getBoundingClientRect();
    pdf.link(r.left - pageRect.left, r.top - pageRect.top, r.width, r.height, { url });
  }

  pdf.save('Michal_Pietraszko_CV.pdf');
}

async function exportSimplePdf(data) {
  const html = buildSimpleHtml(data);
  const holder = document.createElement('div');
  holder.style.cssText = 'position:fixed;left:-99999px;top:0;width:794px;background:#fff;';
  holder.innerHTML = html;
  document.body.appendChild(holder);
  const canvas = await html2canvas(holder, { backgroundColor: '#ffffff', scale: 2, width: 794, windowWidth: 794 });
  const h = canvas.height * (794 / canvas.width);
  document.body.removeChild(holder);
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ unit: 'px', format: [794, Math.ceil(h)], orientation: 'portrait', hotfixes: ['px_scaling'] });
  pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 794, h);
  pdf.save('Michal_Pietraszko_CV_simple.pdf');
}

function buildSimpleHtml({ contact, experience, projects, skills }) {
  const name = contact.fields.find(f => f.key === 'name')?.value || '';
  const surname = contact.fields.find(f => f.key === 'surname')?.value || '';
  const phone = contact.fields.find(f => f.key === 'phone')?.value || '';
  const email = contact.fields.find(f => f.key === 'email')?.value || '';

  const jobs = [...experience.current, ...experience.history];

  const jobsHtml = jobs.map(j => {
    const d = j.details;
    const skillsLine = d.skills.join(', ');
    return `
      <section class="job">
        <h3>${d.position} <span class="company">- ${d.company}</span></h3>
        <div class="meta">${d.level} | ${j.starting} - ${j.ending} | ${d.isFulltime ? 'Full-time' : 'Part-time'}</div>
        <p>${stripTokens(d.description)}</p>
        <div class="skills"><em>${skillsLine}</em></div>
      </section>
    `;
  }).join('');

  const projectsHtml = (projects.items || []).map(p => `
    <section class="job">
      <h3>${p.name}</h3>
      <p>${stripTokens(p.description)}</p>
      <div class="skills"><em>${(p.skills || []).join(', ')}</em></div>
    </section>
  `).join('');

  const skillsHtml = (skills.entries || []).map(s => `<li>${s.name} - ${s.level}</li>`).join('');

  return `<style>
    .simple-cv { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #111; padding: 48px 56px; line-height: 1.45; background: #fff; }
    .simple-cv h1 { margin: 0 0 4px; font-size: 28px; }
    .simple-cv h2 { margin: 28px 0 10px; font-size: 18px; border-bottom: 1px solid #ccc; padding-bottom: 4px; }
    .simple-cv h3 { margin: 14px 0 2px; font-size: 15px; }
    .simple-cv .company { font-weight: 400; color: #555; }
    .simple-cv .meta { font-size: 12px; color: #666; margin-bottom: 6px; }
    .simple-cv .job p { margin: 4px 0; font-size: 13px; }
    .simple-cv .skills { font-size: 12px; color: #444; margin-bottom: 6px; }
    .simple-cv .contact { font-size: 13px; color: #444; margin-bottom: 8px; }
    .simple-cv ul { margin: 4px 0 0 18px; padding: 0; font-size: 13px; }
  </style>
  <div class="simple-cv">
    <h1>${name} ${surname}</h1>
    <div class="contact">${email} | ${phone}</div>
    <h2>Skills</h2>
    <ul>${skillsHtml}</ul>
    <h2>Experience</h2>
    ${jobsHtml}
    ${projectsHtml ? `<h2>Personal projects</h2>${projectsHtml}` : ''}
  </div>`;
}
