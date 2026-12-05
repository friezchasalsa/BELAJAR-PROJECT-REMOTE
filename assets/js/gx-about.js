(function () {
    'use strict';

    var section = document.getElementById('why');
    if (!section || !section.classList.contains('gx-about')) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    section.classList.add('is-js');
    var STOPS = [[56, 225, 255], [47, 107, 255], [124, 92, 255]];
    function gradAt(t) {
        var x = Math.min(0.999, Math.max(0, t)) * (STOPS.length - 1);
        var i = Math.floor(x), f = x - i, a = STOPS[i], b = STOPS[i + 1];
        return 'rgb(' + [0, 1, 2].map(function (k) { return Math.round(a[k] + (b[k] - a[k]) * f); }).join(',') + ')';
    }

    function splitTitle() {
        var n = 0;
        section.querySelectorAll('[data-ab-split]').forEach(function (row) {
            var text = row.textContent.trim();
            var total = text.replace(/ /g, '').length, rowChars = 0;
            row.textContent = '';
            row.setAttribute('aria-hidden', 'true');
            text.split(' ').forEach(function (word, wi, arr) {
                var w = document.createElement('span');
                w.style.cssText = 'display:inline-block;white-space:nowrap';
                for (var i = 0; i < word.length; i++) {
                    var ch = document.createElement('span');
                    ch.className = 'gx-ab-ch';
                    ch.style.setProperty('--i', n++);
                    ch.textContent = word[i];
                    if (row.classList.contains('gx-ab-row-2')) ch.style.color = gradAt(rowChars++ / Math.max(1, total - 1));
                    w.appendChild(ch);
                }
                row.appendChild(w);
                if (wi < arr.length - 1) row.appendChild(document.createTextNode(' '));
            });
            n += 3;
        });
    }
    splitTitle();

    function initReveal() {
        var targets = section.querySelectorAll('[data-ab-reveal], .gx-ab-row, #gx-ab-grid');
        if (reduce || !('IntersectionObserver' in window)) {
            targets.forEach(function (el) { el.classList.add('is-in'); });
            return;
        }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting && e.intersectionRatio >= 0.2) e.target.classList.add('is-in');
                else if (!e.isIntersecting) e.target.classList.remove('is-in');
            });
        }, { threshold: [0, 0.2] });
        targets.forEach(function (el) { io.observe(el); });
    }
    initReveal();

    function initStars() {
        var cv = document.getElementById('gx-ab-canvas');
        if (!cv || !cv.getContext) return;
        var ctx = cv.getContext('2d');
        var W = 0, H = 0, dpr = 1;
        var stars = [], meteor = null, nextMeteor = 0;
        var raf = 0, inView = false;

        function resize() {
            var r = section.getBoundingClientRect();
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            W = Math.max(1, Math.round(r.width));
            H = Math.max(1, Math.round(r.height));
            cv.width = W * dpr;
            cv.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            var count = Math.round(Math.min(150, Math.max(40, (W * H) / 9000)));
            stars = [];
            for (var i = 0; i < count; i++) {
                stars.push({
                    x: Math.random() * W,
                    y: Math.random() * H,
                    r: Math.random() * 1.2 + 0.3,
                    ph: Math.random() * Math.PI * 2,
                    sp: Math.random() * 1.4 + 0.5,
                    vx: -(Math.random() * 0.05 + 0.01),
                    hue: Math.random() < 0.25 ? '170,200,255' : '255,255,255'
                });
            }
            if (reduce) draw(0);
        }

        function spawnMeteor() {
            var x = Math.random() * W * 0.8 + W * 0.1;
            meteor = { x: x, y: -10, vx: -(2.6 + Math.random() * 1.6), vy: 3.2 + Math.random() * 1.4, life: 0 };
        }

        function draw(t) {
            ctx.clearRect(0, 0, W, H);
            var tt = t / 1000;
            for (var i = 0; i < stars.length; i++) {
                var s = stars[i];
                if (!reduce) {
                    s.x += s.vx;
                    if (s.x < -2) s.x = W + 2;
                }
                var a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(tt * s.sp + s.ph));
                ctx.fillStyle = 'rgba(' + s.hue + ',' + a.toFixed(3) + ')';
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.r, 0, 6.2832);
                ctx.fill();
            }
            if (reduce) return;

            if (!meteor && t > nextMeteor) spawnMeteor();
            if (meteor) {
                meteor.x += meteor.vx;
                meteor.y += meteor.vy;
                meteor.life++;
                var len = 90, mag = Math.hypot(meteor.vx, meteor.vy);
                var tx = meteor.x - (meteor.vx / mag) * len;
                var ty = meteor.y - (meteor.vy / mag) * len;
                var g = ctx.createLinearGradient(meteor.x, meteor.y, tx, ty);
                g.addColorStop(0, 'rgba(255,255,255,.95)');
                g.addColorStop(0.4, 'rgba(120,170,255,.45)');
                g.addColorStop(1, 'rgba(120,170,255,0)');
                ctx.strokeStyle = g;
                ctx.lineWidth = 1.6;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(meteor.x, meteor.y);
                ctx.lineTo(tx, ty);
                ctx.stroke();
                if (meteor.y > H + 40 || meteor.x < -120) {
                    meteor = null;
                    nextMeteor = t + 3500 + Math.random() * 5000;
                }
            }
        }

        function loop(t) {
            draw(t);
            raf = requestAnimationFrame(loop);
        }
        function start() {
            if (reduce || raf || !inView || document.hidden) return;
            raf = requestAnimationFrame(loop);
        }
        function stop() {
            if (raf) { cancelAnimationFrame(raf); raf = 0; }
        }

        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
                inView = entries[0].isIntersecting;
                inView ? start() : stop();
            }, { rootMargin: '120px 0px' }).observe(section);
        } else {
            inView = true;
        }
        document.addEventListener('visibilitychange', function () {
            document.hidden ? stop() : start();
        });

        var rt;
        window.addEventListener('resize', function () {
            clearTimeout(rt);
            rt = setTimeout(resize, 150);
        });

        window.addEventListener('load', resize);

        nextMeteor = 1500;
        resize();
        start();
    }
    initStars();

    function initCards() {
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        var MAX = 5;

        section.querySelectorAll('.gx-ab-card').forEach(function (card) {
            var raf = 0, px = 0, py = 0;

            function apply() {
                raf = 0;
                var r = card.getBoundingClientRect();
                var x = px - r.left, y = py - r.top;
                card.style.setProperty('--mx', x + 'px');
                card.style.setProperty('--my', y + 'px');
                if (!reduce) {
                    card.style.setProperty('--ry', ((x / r.width - 0.5) * 2 * MAX).toFixed(2) + 'deg');
                    card.style.setProperty('--rx', (-(y / r.height - 0.5) * 2 * MAX).toFixed(2) + 'deg');
                }
            }
            card.addEventListener('pointermove', function (e) {
                if (e.pointerType && e.pointerType !== 'mouse') return;
                px = e.clientX; py = e.clientY;
                if (!raf) raf = requestAnimationFrame(apply);
            });
            card.addEventListener('pointerleave', function () {
                if (raf) { cancelAnimationFrame(raf); raf = 0; }
                card.style.setProperty('--rx', '0deg');
                card.style.setProperty('--ry', '0deg');
            });
        });
    }
    initCards();
})();
