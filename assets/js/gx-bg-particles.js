
(function () {
    'use strict';

    var THEMES = {
        algorithm: {
            colors: ['--gx-violet', '--gx-violet', '--gx-cyan', '--gx-cyan', '--gx-ink'],
            density: 9500, speed: 7, links: true, meteor: false
        },
        applications: {
            colors: ['--gx-blue', '--gx-blue', '--gx-cyan', '--gx-cyan', '--gx-ink'],
            density: 8500, speed: 6, links: false, meteor: true
        },
        team: {
            colors: ['--gx-blue', '--gx-violet', '--gx-ink', '--gx-ink'],
            density: 8500, speed: 4, links: false, meteor: true
        }
    };

    var MAX_STARS = 220;
    var MAX_PIXELS = 4000000;
    var LINK_DIST = 130;

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var rootStyle = getComputedStyle(document.documentElement);

    function tokenRGB(name, ctx) {
        ctx.fillStyle = 'white';
        ctx.fillStyle = rootStyle.getPropertyValue(name).trim();
        var c = ctx.fillStyle;
        return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }).join(',');
    }

    function rand(min, max) { return min + Math.random() * (max - min); }

    function createField(section, theme) {
        var cv = document.createElement('canvas');
        var ctx = cv.getContext && cv.getContext('2d');
        if (!ctx) return;

        cv.className = 'gx-bg-canvas';
        cv.setAttribute('aria-hidden', 'true');
        section.classList.add('gx-has-bg');
        section.insertBefore(cv, section.firstChild);

        var colors = theme.colors.map(function (n) { return tokenRGB(n, ctx); });
        var W = 0, H = 0, stars = [];
        var raf = 0, last = 0, inView = false;
        var meteor = null, wait = rand(1.5, 4);

        function makeStar(i) {
            var node = theme.links && i % 3 === 0;
            return {
                x: Math.random(),
                y: Math.random(),
                r: node ? rand(1.4, 2.4) : rand(0.4, 1.6),
                node: node,
                color: colors[Math.floor(Math.random() * colors.length)],
                ph: rand(0, 6.2832),
                tw: rand(0.5, 1.9),
                vx: rand(-1, -0.3) * theme.speed,
                vy: rand(-0.35, 0.35) * theme.speed
            };
        }

        function resize() {
            var w = section.clientWidth, h = section.clientHeight;
            if (!w || !h || (w === W && h === H)) return;
            W = w; H = h;

            var dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (W * H)));
            cv.width = Math.round(W * dpr);
            cv.height = Math.round(H * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            var count = Math.round(Math.min(MAX_STARS, Math.max(40, (W * H) / theme.density)));
            while (stars.length < count) stars.push(makeStar(stars.length));
            stars.length = count;

            draw(last / 1000, 0);
        }

        function drawLinks() {
            var nodes = stars.filter(function (s) { return s.node; });
            ctx.lineWidth = 1;
            for (var i = 0; i < nodes.length; i++) {
                for (var j = i + 1; j < nodes.length; j++) {
                    var a = nodes[i], b = nodes[j];
                    var d = Math.hypot((a.x - b.x) * W, (a.y - b.y) * H);
                    if (d > LINK_DIST) continue;
                    ctx.strokeStyle = 'rgba(' + a.color + ',' + (0.28 * (1 - d / LINK_DIST)).toFixed(3) + ')';
                    ctx.beginPath();
                    ctx.moveTo(a.x * W, a.y * H);
                    ctx.lineTo(b.x * W, b.y * H);
                    ctx.stroke();
                }
            }
        }

        function drawMeteor(dt) {
            if (!meteor) {
                wait -= dt;
                if (wait > 0) return;
                // muncul di bagian section yang sedang terlihat di layar
                var top = Math.max(0, -section.getBoundingClientRect().top);
                meteor = {
                    x: rand(0.2, 0.95) * W,
                    y: Math.min(H, top + rand(0, window.innerHeight * 0.4)),
                    vx: -rand(160, 250),
                    vy: rand(190, 280),
                    age: 0,
                    ttl: rand(1.1, 1.8),
                    color: colors[0]
                };
            }
            var m = meteor;
            m.age += dt;
            m.x += m.vx * dt;
            m.y += m.vy * dt;
            if (m.age >= m.ttl) {
                meteor = null;
                wait = rand(3.5, 8.5);
                return;
            }
            var fade = Math.sin(Math.PI * m.age / m.ttl);   // muncul dan hilang halus
            var mag = Math.hypot(m.vx, m.vy);
            var tx = m.x - (m.vx / mag) * 90, ty = m.y - (m.vy / mag) * 90;
            var g = ctx.createLinearGradient(m.x, m.y, tx, ty);
            g.addColorStop(0, 'rgba(255,255,255,' + (0.9 * fade).toFixed(3) + ')');
            g.addColorStop(0.4, 'rgba(' + m.color + ',' + (0.5 * fade).toFixed(3) + ')');
            g.addColorStop(1, 'rgba(' + m.color + ',0)');
            ctx.strokeStyle = g;
            ctx.lineWidth = 1.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(m.x, m.y);
            ctx.lineTo(tx, ty);
            ctx.stroke();
        }

        function draw(t, dt) {
            ctx.clearRect(0, 0, W, H);

            for (var i = 0; i < stars.length; i++) {
                var s = stars[i];
                if (dt) {
                    s.x = (s.x + (s.vx * dt) / W + 1) % 1;
                    s.y = (s.y + (s.vy * dt) / H + 1) % 1;
                }
                var a = 0.3 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.tw + s.ph));
                var x = s.x * W, y = s.y * H;

                if (s.r > 1.3) {
                    ctx.fillStyle = 'rgba(' + s.color + ',' + (a * 0.16).toFixed(3) + ')';
                    ctx.beginPath();
                    ctx.arc(x, y, s.r * 3.5, 0, 6.2832);
                    ctx.fill();
                }
                ctx.fillStyle = 'rgba(' + s.color + ',' + a.toFixed(3) + ')';
                ctx.beginPath();
                ctx.arc(x, y, s.r, 0, 6.2832);
                ctx.fill();
            }

            if (theme.links) drawLinks();
            if (theme.meteor && dt) drawMeteor(dt);
        }

        function loop(now) {
            var dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
            last = now;
            draw(now / 1000, dt);
            raf = requestAnimationFrame(loop);
        }
        function start() {
            if (reduce || raf || !inView || document.hidden) return;
            last = 0;
            raf = requestAnimationFrame(loop);
        }
        function stop() {
            if (raf) { cancelAnimationFrame(raf); raf = 0; }
        }

        resize();

        if ('ResizeObserver' in window) {
            new ResizeObserver(resize).observe(section);
        } else {
            window.addEventListener('resize', resize);
            window.addEventListener('load', resize);
        }

        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
                inView = entries[entries.length - 1].isIntersecting;
                inView ? start() : stop();
            }, { rootMargin: '120px 0px' }).observe(section);
        } else {
            inView = true;
            start();
        }
        document.addEventListener('visibilitychange', function () {
            document.hidden ? stop() : start();
        });
    }

    Object.keys(THEMES).forEach(function (id) {
        var section = document.getElementById(id);
        if (section && !section.querySelector(':scope > .gx-bg-canvas')) {
            createField(section, THEMES[id]);
        }
    });
})();
