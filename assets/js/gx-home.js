
(() => {
    'use strict';

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const $ = (s, r = document) => r.querySelector(s);
    const rand = (a, b) => a + Math.random() * (b - a);
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    function initNav() {
        const nav = $('.gx-nav');
        const menu = $('.gx-menu');
        const goo = $('.gx-goo');
        if (!nav || !menu || !goo) return;

        const NAVH = 72;
        const IN = 260, OUT = 520;
        const EASE_IN = 'cubic-bezier(0.55, 0.055, 0.675, 0.19)';
        const EASE_OUT = 'cubic-bezier(0.215, 0.61, 0.355, 1)';

        const collapseEl = $('#navbarSupportedContent');
        const links = [...menu.querySelectorAll('.nav-link')];
        const targetOf = (a) => {
            const h = a.getAttribute('href');
            return h && h.startsWith('#') && h.length > 1 ? document.getElementById(h.slice(1)) : null;
        };

        const stops = links.map((a) => ({ a, t: targetOf(a) })).filter((s) => s.t);
        if (!stops.length) return;

        const blobs = [0, 1].map(() => {
            const b = document.createElement('span');
            b.className = 'gx-blob';
            if (!reduce) {
                for (let i = 0; i < 8; i++) {
                    const q = document.createElement('i');
                    q.style.setProperty('--x', rand(4, 92).toFixed(1) + '%');
                    q.style.setProperty('--s', rand(5, 11).toFixed(1) + 'px');
                    q.style.setProperty('--d', rand(2.4, 4.2).toFixed(2) + 's');
                    q.style.setProperty('--delay', '-' + rand(0, 4).toFixed(2) + 's');
                    q.style.setProperty('--dx', rand(-10, 10).toFixed(1) + 'px');
                    b.appendChild(q);
                }
            }
            goo.appendChild(b);
            return b;
        });

        let T = [];
        let lock = false;
        let pendingIdx = -1;
        let textIdx = -2;
        let activeIdx = 0;
        let timers = [];
        let ticking = false;
        const later = (fn, ms) => timers.push(setTimeout(fn, ms));
        const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

        const rectOf = (a) => ({ x: a.offsetLeft, y: a.offsetTop, w: a.offsetWidth, h: a.offsetHeight });

        function put(b, a, sx, sy, ox, oy, op) {
            const r = rectOf(a);
            if (b._w !== r.w) { b.style.width = r.w + 'px'; b._w = r.w; }
            if (b._h !== r.h) { b.style.height = r.h + 'px'; b._h = r.h; }
            if (b._out) { b.classList.remove('is-out'); b._out = false; }
            b.style.visibility = 'visible';
            b.style.transformOrigin = `${ox * 100}% ${oy * 100}%`;
            b.style.transform = `translate(${r.x}px, ${r.y}px) scale(${sx}, ${sy})`;
            b.style.opacity = op;
            b._x = r.x; b._y = r.y; b._sx = sx; b._sy = sy;
        }
        function hide(b) {
            b.style.opacity = 0; b.style.visibility = 'hidden';
            b.classList.add('is-out'); b._out = true;
            b._sx = 0; b._sy = 0;
        }

        function setText(idx) {
            if (idx === textIdx) return;
            textIdx = idx;
            stops.forEach((s, i) => {
                const on = i === idx;
                s.a.classList.toggle('active', on);
                if (on) s.a.setAttribute('aria-current', 'page'); else s.a.removeAttribute('aria-current');
            });
            if (idx >= 0) activeIdx = idx;
        }

        function measure() {
            const maxY = Math.max(0, document.documentElement.scrollHeight - innerHeight);
            T = stops.map((s, i) => i === 0 ? 0
                : Math.min(maxY, Math.max(0, s.t.getBoundingClientRect().top + scrollY - NAVH)));
            for (let i = 1; i < T.length; i++) T[i] = Math.max(T[i], T[i - 1]);
        }

        function renderScroll() {
            const n = stops.length, y = scrollY;
            let k = 0;
            while (k + 1 < n && y >= T[k + 1]) k++;
            let p = 0;
            if (k + 1 < n && T[k + 1] > T[k]) p = Math.min(1, Math.max(0, (y - T[k]) / (T[k + 1] - T[k])));

            setText(p < .5 ? k : k + 1);
            const [b0, b1] = blobs;
            const A = stops[k].a;

            if (p <= 0.001 || k + 1 >= n) { put(b0, A, 1, 1, .5, .5, 1); hide(b1); return; }

            const B = stops[k + 1].a;
            const ra = rectOf(A), rb = rectOf(B);
            const horiz = Math.abs(rb.x - ra.x) >= Math.abs(rb.y - ra.y);
            const fwd = horiz ? rb.x > ra.x : rb.y > ra.y;
            const pinch = 1 - .3 * Math.sin(Math.PI * p);
            const sA = Math.max(1 - p, .0001), sB = Math.max(p, .0001);

            if (horiz) {
                put(b0, A, sA, pinch, fwd ? 1 : 0, .5, 1);
                put(b1, B, sB, pinch, fwd ? 0 : 1, .5, 1);
            } else {
                put(b0, A, pinch, sA, .5, fwd ? 1 : 0, 1);
                put(b1, B, pinch, sB, .5, fwd ? 0 : 1, 1);
            }
        }

        function startBlackhole(j, target) {
            clearTimers();
            lock = true;
            pendingIdx = j;
            goo.classList.add('is-click');
            setText(-1);

            blobs.forEach((b) => {
                b.classList.add('is-out'); b._out = true;
                const full = b._sx > .98 && b._sy > .98;
                b.style.transition = full
                    ? `transform ${IN}ms ${EASE_IN}, opacity ${IN}ms ${EASE_IN}`
                    : `opacity ${IN * .6}ms ${EASE_IN}`;
                if (full) {
                    b.style.transformOrigin = '50% 50%';
                    b.style.transform = `translate(${b._x}px, ${b._y}px) scale(0, 0)`;
                }
                b.style.opacity = 0;
            });

            scrollTo({ top: target, behavior: 'smooth' });

            later(() => {
                const b = blobs[0], dest = stops[j].a;
                blobs.forEach((x) => { x.style.transition = 'none'; hide(x); });
                b.style.transition = 'none';
                put(b, dest, 0, 0, .5, .5, 0);
                void b.offsetWidth;
                b.style.transition = `transform ${OUT}ms ${EASE_OUT}, opacity ${OUT * .8}ms ease-out`;
                put(b, dest, 1, 1, .5, .5, 1);
                setText(j);
            }, IN);

            const t0 = performance.now();
            let last = scrollY, still = 0;
            (function wait(now) {
                if (!lock) return;
                const y = scrollY, el = now - t0;
                still = Math.abs(y - last) < .5 ? still + 1 : 0;
                last = y;
                const arrived = Math.abs(y - target) < 2 || (el > 250 && still > 8);
                if ((arrived && el >= IN + OUT + 40) || el > 3000) finish();
                else requestAnimationFrame(wait);
            })(t0);
        }

        function finish() {
            if (!lock) return;
            lock = false;
            clearTimers();
            goo.classList.remove('is-click');
            blobs.forEach((b) => { b.style.transition = ''; });
            measure();
            textIdx = -2;
            renderScroll();
        }

        function goTo(j) {
            measure();
            const target = T[j];
            if (lock && j === pendingIdx) return;
            if (!lock && (reduce || j === activeIdx)) {
                scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' });
                return;
            }
            startBlackhole(j, target);
        }

        links.forEach((a) => {
            a.addEventListener('click', (e) => {
                e.preventDefault();
                const j = stops.findIndex((s) => s.a === a);
                if (j < 0) return;
                if (collapseEl && collapseEl.classList.contains('show') && window.bootstrap) {
                    window.bootstrap.Collapse.getOrCreateInstance(collapseEl).hide();
                }
                goTo(j);
            });
        });

        ['wheel', 'touchstart'].forEach((ev) => addEventListener(ev, () => { if (lock) finish(); }, { passive: true }));
        addEventListener('keydown', (e) => {
            if (lock && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) finish();
        });

        addEventListener('scroll', () => {
            nav.classList.toggle('is-scrolled', scrollY > 24);
            if (lock || ticking) return;
            ticking = true;
            requestAnimationFrame(() => { ticking = false; renderScroll(); });
        }, { passive: true });

        const resync = () => { measure(); if (!lock) renderScroll(); };
        addEventListener('resize', resync);
        addEventListener('load', resync);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(resync);
        if (collapseEl) ['show.bs.collapse', 'shown.bs.collapse', 'hidden.bs.collapse']
            .forEach((ev) => collapseEl.addEventListener(ev, () => requestAnimationFrame(resync)));
        if ('ResizeObserver' in window) new ResizeObserver(resync).observe(document.body);

        nav.classList.toggle('is-scrolled', scrollY > 24);
        resync();
    }

    function initTitle() {
        const stops = [[59, 123, 255], [139, 109, 255], [56, 225, 255]];
        const mix = (t) => {
            const seg = t * (stops.length - 1);
            const i = Math.min(Math.floor(seg), stops.length - 2);
            const f = seg - i;
            return stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * f));
        };

        let idx = 0;
        document.querySelectorAll('.gx-title [data-split]').forEach((el) => {
            const text = el.textContent.trim();
            const colored = el.classList.contains('gx-row-2');
            el.setAttribute('aria-label', text);
            el.textContent = '';
            [...text].forEach((ch, i, arr) => {
                const s = document.createElement('span');
                s.className = 'ch';
                s.setAttribute('aria-hidden', 'true');
                s.style.setProperty('--i', idx++);
                s.textContent = ch;
                if (colored) s.style.color = `rgb(${mix(arr.length > 1 ? i / (arr.length - 1) : 0)})`;
                el.appendChild(s);
            });
        });
    }

    function initGalaxy() {
        const cv = $('#gx-canvas');
        const hero = $('#home');
        if (!cv || !hero) return;
        const ctx = cv.getContext('2d');

        const CAP = 10;
        const CLASSES = [
            { name: 'HAM', c: [56, 225, 255] },
            { name: 'SPAM', c: [255, 138, 76] },
        ];
        const UNK = [200, 205, 255];

        let W = 0, H = 0, dpr = 1, SP = 34, R = 54;
        let stars = [], grays = [], clusters = [], respawn = [];
        let rings = [], flashes = [], debris = [];
        let mx = 0, my = 0, tmx = 0, tmy = 0;
        let raf = 0, last = 0, NOW = 0;

        const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
        const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
        const lerpCol = (a, b, k) => { for (let i = 0; i < 3; i++) a[i] += (b[i] - a[i]) * k; };
        const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

        const mkGray = (fade) => ({
            x: rand(0, W), y: rand(0, H),
            bx: rand(-9, 9), by: rand(-9, 9), vx: 0, vy: 0,
            r: rand(1.4, 2.4), a: fade ? 0 : rand(.5, .85), col: UNK.slice(),
        });

        function avoidRects() {
            const hr = hero.getBoundingClientRect();
            const out = [];
            const add = (r, pad = 0) => {
                if (!r || (!r.width && !r.height)) return;
                out.push({ l: r.left - hr.left - pad, r: r.right - hr.left + pad, t: r.top - hr.top - pad, b: r.bottom - hr.top + pad });
            };
            ['.gx-label', '.gx-btn', '.gx-card', '.gx-scroll', '.gx-legend'].forEach((s) => { const el = $(s); if (el) add(el.getBoundingClientRect()); });
            ['.gx-title', '.gx-desc', '.gx-desc-id'].forEach((s) => { 
                const el = $(s);
                if (!el) return;
                const rg = document.createRange();
                rg.selectNodeContents(el);
                add(rg.getBoundingClientRect());
            });
            return out;
        }

        function pickPos(self) {
            const rects = avoidRects();
            const ok = [];
            let best = null, bestPen = Infinity;
            const yMin = Math.min(100 + R + 18, H * .4), yMax = Math.max(H - R - 24, H * .6);
            for (let i = 0; i < 60; i++) {
                const x = rand(R + 12, Math.max(R + 13, W - R - 12)), y = rand(yMin, yMax);
                let pen = 0;
                for (const r of rects) {
                    const dx = Math.max(r.l - x, 0, x - r.r), dy = Math.max(r.t - y, 0, y - r.b);
                    const d = Math.hypot(dx, dy);
                    if (d < R + 14) pen += R + 14 - d;
                }
                for (const c of clusters) {
                    if (c !== self && c.state !== 'rest') {
                        const d = Math.hypot(c.x - x, c.y - y);
                        if (d < R * 3) pen += R * 3 - d;
                    }
                }
                if (pen === 0) ok.push({ x, y });
                if (pen < bestPen) { bestPen = pen; best = { x, y }; }
            }
            return ok.length ? ok[(Math.random() * ok.length) | 0] : best;
        }

        const ping = (x, y, col, max = 34) => rings.push({ x, y, col, max, life: .8, ml: .8, w: 1.5 });

        function seed(c) {
            c.members = [{ x: c.x, y: c.y, ox: 0, oy: 0, r: 3, a: 0, col: c.cls.c.slice(), arrived: true, ph: rand(0, 6.28) }];
            ping(c.x, c.y, c.cls.c);
        }

        function recruit(c) {
            let bi = -1, bd = Infinity;
            grays.forEach((g, i) => {
                if (g.a < .5) return;
                const d = Math.hypot(g.x - c.x, g.y - c.y);
                if (d < bd) { bd = d; bi = i; }
            });
            if (bi < 0) return;
            const g = grays.splice(bi, 1)[0];
            c.members.push({
                x: g.x, y: g.y, ox: gauss() * SP, oy: gauss() * SP,
                r: g.r + .6, a: g.a, col: g.col, arrived: false, ph: rand(0, 6.28),
            });
            respawn.push(rand(.8, 1.6));
        }

        function startCollapse(c) {
            c.state = 'collapse'; c.t0 = NOW; c.dur = 1.1;
            c.members.forEach((m) => { m.sx = m.x - c.x; m.sy = m.y - c.y; m.e = 0; });
        }

        function explode(c) {
            const cc = c.cls.c;
            for (let i = 0; i < 36; i++) {
                const ang = rand(0, 6.283), sp = rand(90, 360), life = rand(.6, 1.25);
                debris.push({
                    x: c.x, y: c.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
                    life, ml: life, r: rand(1, 2.7), col: i % 3 === 0 ? [255, 255, 255] : cc,
                });
            }
            rings.push({ x: c.x, y: c.y, col: cc, max: 160, life: .85, ml: .85, w: 2.4 });
            rings.push({ x: c.x, y: c.y, col: [255, 255, 255], max: 95, life: .55, ml: .55, w: 1.2 });
            flashes.push({ x: c.x, y: c.y, col: cc, life: .45, ml: .45 });
            for (const g of grays) {
                const d = Math.hypot(g.x - c.x, g.y - c.y);
                if (d > 1 && d < 260) {
                    const f = (260 - d) / 260 * 380;
                    g.vx += (g.x - c.x) / d * f; g.vy += (g.y - c.y) / d * f;
                }
            }
            c.state = 'rest'; c.timer = rand(.9, 1.8); c.members = []; c.core = null; c.labelT = 0;
        }

        function updateCluster(c, dt) {
            const labelTarget = (c.state === 'grow' && c.members.length >= 2) ? 1 : 0;
            c.labelA += (labelTarget - c.labelA) * (1 - Math.exp(-dt * (labelTarget ? 3 : 9)));

            if (c.state === 'rest') {
                c.timer -= dt;
                if (c.timer <= 0) {
                    const p = pickPos(c);
                    c.x = p.x; c.y = p.y;
                    seed(c);
                    c.state = 'grow'; c.growT = .9;
                }
                return;
            }

            if (c.state === 'grow') {
                c.growT -= dt;
                const transit = c.members.filter((m) => !m.arrived).length;
                if (c.members.length < CAP && c.growT <= 0 && transit < 2) { recruit(c); c.growT = rand(.5, .95); }
                for (const m of c.members) {
                    const tx = c.x + m.ox + Math.sin(NOW * 1.1 + m.ph) * 3, ty = c.y + m.oy + Math.cos(NOW * 1.3 + m.ph) * 3;
                    const dx = tx - m.x, dy = ty - m.y, k = 1 - Math.exp(-dt * (m.arrived ? 5 : 3));
                    m.x += dx * k; m.y += dy * k;
                    if (!m.arrived && Math.hypot(dx, dy) < 7) m.arrived = true;
                    lerpCol(m.col, c.cls.c, 1 - Math.exp(-dt * 4));
                    m.a = Math.min(1, m.a + dt * 2);
                }
                if (c.members.length >= CAP && c.members.every((m) => m.arrived)) startCollapse(c);
                return;
            }

            if (c.state === 'collapse') {
                const tt = clamp((NOW - c.t0) / c.dur, 0, 1);
                const e = Math.pow(tt, 2.6);
                const ang = e * 2.6, cs = Math.cos(ang), sn = Math.sin(ang), sc = 1 - e;
                for (const m of c.members) {
                    m.x = c.x + (m.sx * cs - m.sy * sn) * sc;
                    m.y = c.y + (m.sx * sn + m.sy * cs) * sc;
                    m.e = e;
                }
                for (const g of grays) {
                    const d = Math.hypot(c.x - g.x, c.y - g.y);
                    if (d < 190 && d > 2) { g.x += (c.x - g.x) * dt * .9 * e; g.y += (c.y - g.y) * dt * .9 * e; }
                }
                if (tt >= 1) { c.state = 'core'; c.core = { t: 0, dur: .3 }; c.members = []; }
                return;
            }

            if (c.state === 'core') {
                c.core.t += dt;
                if (c.core.t >= c.core.dur) explode(c);
            }
        }

        function update(dt) {
            const km = 1 - Math.exp(-dt * 3);
            mx += (tmx - mx) * km; my += (tmy - my) * km;

            for (const g of grays) {
                g.vx += (g.bx - g.vx) * dt * 1.5; g.vy += (g.by - g.vy) * dt * 1.5;
                g.x += g.vx * dt; g.y += g.vy * dt;
                if (g.x < -10) g.x = W + 10; else if (g.x > W + 10) g.x = -10;
                if (g.y < -10) g.y = H + 10; else if (g.y > H + 10) g.y = -10;
                if (g.a < .85) g.a = Math.min(.85, g.a + dt * .8);
            }
            for (let i = respawn.length - 1; i >= 0; i--) {
                respawn[i] -= dt;
                if (respawn[i] <= 0) { grays.push(mkGray(true)); respawn.splice(i, 1); }
            }
            clusters.forEach((c) => updateCluster(c, dt));

            for (const r of rings) r.life -= dt;
            for (const f of flashes) f.life -= dt;
            for (const d of debris) {
                d.x += d.vx * dt; d.y += d.vy * dt;
                const k = Math.exp(-dt * 2.2); d.vx *= k; d.vy *= k;
                d.life -= dt;
            }
            rings = rings.filter((r) => r.life > 0);
            flashes = flashes.filter((f) => f.life > 0);
            debris = debris.filter((d) => d.life > 0);
        }

        function dot(x, y, r, col, a) {
            ctx.fillStyle = rgba(col, a * .9);
            ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
            ctx.fillStyle = rgba(col, a * .14);
            ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, 6.283); ctx.fill();
        }

        function draw() {
            ctx.clearRect(0, 0, W, H);
            const ox = mx * 6, oy = my * 6;

            ctx.fillStyle = '#cfd6ff';
            for (const s of stars) {
                ctx.globalAlpha = (.35 + .65 * Math.abs(Math.sin(NOW * s.s + s.p))) * s.z;
                ctx.beginPath();
                ctx.arc(s.x + mx * s.z * 14, s.y + my * s.z * 14, s.r, 0, 6.283);
                ctx.fill();
            }
            ctx.globalAlpha = 1;

            for (const g of grays) dot(g.x + ox, g.y + oy, g.r, g.col, g.a);

            for (const c of clusters) {
                for (const m of c.members) {
                    if (!m.arrived && c.state === 'grow') {
                        const tx = c.x + m.ox, ty = c.y + m.oy;
                        ctx.strokeStyle = rgba(c.cls.c, .2); ctx.lineWidth = 1;
                        ctx.beginPath(); ctx.moveTo(m.x + ox, m.y + oy); ctx.lineTo(tx + ox, ty + oy); ctx.stroke();
                    }
                    if (c.state === 'collapse') {
                        const col = c.cls.c.map((v, i) => v + (255 - v) * m.e * .85);
                        dot(m.x + ox, m.y + oy, m.r * (1 + m.e * .6), col, 1);
                    } else {
                        dot(m.x + ox, m.y + oy, m.r * Math.min(1, m.a * 1.2 + .1), m.col, m.a);
                    }
                }
            }

            ctx.globalCompositeOperation = 'lighter';
            for (const c of clusters) {
                if (c.state === 'collapse') {
                    const e = clamp((NOW - c.t0) / c.dur, 0, 1), rr = 14 + 26 * e;
                    const g = ctx.createRadialGradient(c.x + ox, c.y + oy, 0, c.x + ox, c.y + oy, rr);
                    g.addColorStop(0, rgba([255, 255, 255], .5 * e)); g.addColorStop(1, rgba(c.cls.c, 0));
                    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x + ox, c.y + oy, rr, 0, 6.283); ctx.fill();
                }
                if (c.state === 'core') {
                    const u = c.core.t / c.core.dur, rr = 26 + 34 * u;
                    const g = ctx.createRadialGradient(c.x + ox, c.y + oy, 0, c.x + ox, c.y + oy, rr);
                    g.addColorStop(0, rgba([255, 255, 255], .95)); g.addColorStop(.35, rgba(c.cls.c, .5)); g.addColorStop(1, rgba(c.cls.c, 0));
                    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x + ox, c.y + oy, rr, 0, 6.283); ctx.fill();
                    ctx.fillStyle = 'rgba(255,255,255,.95)';
                    ctx.beginPath(); ctx.arc(c.x + ox, c.y + oy, 4 + 6 * u, 0, 6.283); ctx.fill();
                }
            }
            for (const f of flashes) {
                const u = f.life / f.ml, rr = 130;
                const g = ctx.createRadialGradient(f.x + ox, f.y + oy, 0, f.x + ox, f.y + oy, rr);
                g.addColorStop(0, rgba([255, 255, 255], .7 * u)); g.addColorStop(.4, rgba(f.col, .35 * u)); g.addColorStop(1, rgba(f.col, 0));
                ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x + ox, f.y + oy, rr, 0, 6.283); ctx.fill();
            }
            for (const r of rings) {
                const ph = 1 - r.life / r.ml, rad = r.max * (1 - Math.pow(1 - ph, 3));
                ctx.strokeStyle = rgba(r.col, (1 - ph) * .75); ctx.lineWidth = r.w * (1 - ph) + .5;
                ctx.beginPath(); ctx.arc(r.x + ox, r.y + oy, rad, 0, 6.283); ctx.stroke();
            }
            for (const d of debris) {
                const a = d.life / d.ml;
                ctx.strokeStyle = rgba(d.col, a * .35); ctx.lineWidth = d.r * .8;
                ctx.beginPath(); ctx.moveTo(d.x + ox, d.y + oy); ctx.lineTo(d.x - d.vx * .035 + ox, d.y - d.vy * .035 + oy); ctx.stroke();
                ctx.fillStyle = rgba(d.col, a);
                ctx.beginPath(); ctx.arc(d.x + ox, d.y + oy, d.r, 0, 6.283); ctx.fill();
            }
            ctx.globalCompositeOperation = 'source-over';

            ctx.font = '700 12px "Courier New", monospace';
            ctx.textAlign = 'center';
            if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
            for (const c of clusters) {
                if (c.labelA < .01) continue;
                const y = c.y - SP * 1.6 - 8 + (1 - c.labelA) * 8;
                ctx.globalAlpha = c.labelA * .9;
                ctx.fillStyle = rgba(c.cls.c, 1);
                ctx.fillText(c.cls.name, c.x + ox, y + oy);
                const w = ctx.measureText(c.cls.name).width * .5;
                ctx.globalAlpha = c.labelA * .35;
                ctx.fillRect(c.x + ox - w, y + oy + 6, w * 2, 1);
            }
            ctx.globalAlpha = 1;
            if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
        }

        function build() {
            const n = Math.round(clamp((W * H) / 7000, 70, 240));
            stars = Array.from({ length: n }, () => ({
                x: Math.random() * W, y: Math.random() * H,
                z: rand(.2, 1), r: rand(.4, 1.4), p: rand(0, 6.28), s: rand(.6, 1.8),
            }));
            SP = clamp(Math.min(W, H) * .05, 26, 36);
            R = SP * 1.6;
            grays = Array.from({ length: Math.round(clamp((W * H) / 80000, 10, 18)) }, () => mkGray(false));
            grays.forEach((g) => { g.vx = g.bx; g.vy = g.by; });
            respawn = []; rings = []; flashes = []; debris = [];
            clusters = CLASSES.map((cls, i) => ({
                cls, state: 'rest', timer: i ? 2.6 : .6, x: 0, y: 0,
                members: [], labelA: 0, growT: 0, core: null, t0: 0, dur: 1.1,
            }));

            if (reduce) {
                clusters.forEach((c) => {
                    const p = pickPos(c); c.x = p.x; c.y = p.y; c.state = 'grow';
                    c.members = Array.from({ length: 6 }, () => ({
                        x: c.x, y: c.y, ox: gauss() * SP, oy: gauss() * SP, r: rand(2, 3), a: 1, col: c.cls.c.slice(), arrived: true, ph: 0,
                    }));
                    c.members.forEach((m) => { m.x = c.x + m.ox; m.y = c.y + m.oy; });
                    c.labelA = 1;
                });
                draw();
            }
        }

        function size() {
            const r = hero.getBoundingClientRect();
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            W = r.width; H = r.height;
            cv.width = W * dpr; cv.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            build();
        }

        const loop = (ts) => {
            const t = ts / 1000;
            const dt = last ? Math.min(t - last, .05) : .016;
            last = t; NOW = t;
            update(dt);
            draw();
            raf = requestAnimationFrame(loop);
        };

        size();
        new ResizeObserver(size).observe(hero);

        if (!reduce) {

            new IntersectionObserver(([e]) => {
                if (e.isIntersecting) { if (!raf) raf = requestAnimationFrame(loop); }
                else { cancelAnimationFrame(raf); raf = 0; last = 0; }
            }).observe(hero);

            const card = $('#gx-card');
            if (matchMedia('(pointer: fine)').matches) {
                hero.addEventListener('pointermove', (e) => {
                    const r = hero.getBoundingClientRect();
                    tmx = (e.clientX - r.left) / r.width - .5;
                    tmy = (e.clientY - r.top) / r.height - .5;
                    if (card) {
                        card.style.setProperty('--ry', (tmx * 10).toFixed(2) + 'deg');
                        card.style.setProperty('--rx', (-tmy * 8).toFixed(2) + 'deg');
                    }
                });
                hero.addEventListener('pointerleave', () => {
                    tmx = tmy = 0;
                    if (card) { card.style.setProperty('--ry', '0deg'); card.style.setProperty('--rx', '0deg'); }
                });
            }
        }
    }

    function initDemo() {
        const mail = $('#gx-mail');
        if (!mail) return;

        const TEXT = 'Congratulations! You won a free prize. Click here to claim your reward!';
        const KEYS = ['free', 'prize', 'click'];
        const FINAL = 92;
        const words = TEXT.split(' ');

        const card = $('#gx-card');
        const algo = $('#gx-algo');
        const status = $('#gx-status');
        const result = $('#gx-result');
        const pct = $('#gx-pct');
        const bar = $('#gx-bar');
        const chips = [...document.querySelectorAll('.gx-chip')];
        const caret = Object.assign(document.createElement('span'), { className: 'gx-caret' });

        const keyOf = (w) => w.toLowerCase().replace(/[^a-z]/g, '');

        function build() {
            mail.textContent = '';
            return words.map((w, i) => {
                const s = document.createElement('span');
                s.className = 'gx-w';
                s.dataset.t = w;
                mail.append(s);
                if (i < words.length - 1) mail.append(' ');
                return s;
            });
        }

        function reset() {
            card.classList.remove('is-run');
            algo.classList.remove('is-calc');
            result.classList.remove('is-in');
            chips.forEach((c) => c.classList.remove('on'));
            pct.textContent = '0%';
            bar.style.width = '0';
            status.textContent = 'Menunggu input…';
        }

        function count(to, dur) {
            return new Promise((res) => {
                const t0 = performance.now();
                (function step(n) {
                    const p = Math.min((n - t0) / dur, 1);
                    pct.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + '%';
                    p < 1 ? requestAnimationFrame(step) : res();
                })(t0);
            });
        }

        if (reduce) {
            const spans = build();
            let n = 0;
            spans.forEach((s) => {
                s.textContent = s.dataset.t;
                if (KEYS.includes(keyOf(s.dataset.t))) { s.classList.add('hit'); chips[n++]?.classList.add('on'); }
            });
            status.textContent = 'Selesai ✓';
            result.classList.add('is-in');
            pct.textContent = FINAL + '%';
            bar.style.width = FINAL + '%';
            return;
        }

        (async function cycle() {
            for (;;) {
                while (document.hidden) await sleep(400);
                reset();
                const spans = build();
                await sleep(900);

                for (const s of spans) {
                    s.after(caret);
                    for (const ch of s.dataset.t) { s.textContent += ch; await sleep(24); }
                    await sleep(40);
                }
                caret.remove();
                await sleep(350);

                card.classList.add('is-run');
                algo.classList.add('is-calc');
                status.textContent = 'Mengekstrak kata kunci…';
                await sleep(500);
                let n = 0;
                for (const s of spans) {
                    const k = keyOf(s.dataset.t);
                    if (KEYS.includes(k)) {
                        s.classList.add('hit');
                        chips[n++]?.classList.add('on');
                        status.textContent = `Kata “${k}” sering muncul di spam`;
                        await sleep(700);
                    }
                }

                status.textContent = 'Menghitung P(spam | kata)…';
                await sleep(1000);
                algo.classList.remove('is-calc');
                card.classList.remove('is-run');

                result.classList.add('is-in');
                bar.style.width = FINAL + '%';
                status.textContent = 'Selesai ✓';
                await count(FINAL, 1300);
                await sleep(4200);

                result.classList.remove('is-in');
                await sleep(600);
            }
        })();
    }

    const start = () => { initTitle(); initNav(); initGalaxy(); initDemo(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
