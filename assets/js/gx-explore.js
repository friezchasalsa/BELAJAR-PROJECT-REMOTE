(() => {
    'use strict';

    const section = document.getElementById('algorithm');
    if (!section) return;

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasIO = 'IntersectionObserver' in window;

    function splitTitle() {
        const mix = (t) => {
            const [from, to, f] = t < .5
                ? ['--gx-blue', '--gx-violet', t * 2]
                : ['--gx-violet', '--gx-cyan', (t - .5) * 2];
            return `color-mix(in srgb, var(${to}) ${Math.round(f * 100)}%, var(${from}))`;
        };
        let idx = 0;
        section.querySelectorAll('.gx-ex-title [data-split]').forEach((el) => {
            const chars = [...el.textContent.trim()];
            const colored = el.classList.contains('gx-ex-row-2');
            el.textContent = '';
            chars.forEach((ch, i) => {
                const s = document.createElement('span');
                s.className = 'ch';
                s.setAttribute('aria-hidden', 'true');
                s.style.setProperty('--i', idx++);
                s.textContent = ch === ' ' ? ' ' : ch;
                if (colored) s.style.color = mix(chars.length > 1 ? i / (chars.length - 1) : 0);
                el.appendChild(s);
            });
        });
    }

    function initReveal() {
        const els = section.querySelectorAll('[data-reveal], .gx-ex-title');
        if (reduce || !hasIO) {
            els.forEach((el) => el.classList.add('is-in'));
        } else {
            const io = new IntersectionObserver((entries) => {
                entries.forEach((en) => {
                    if (en.intersectionRatio >= .2) en.target.classList.add('is-in');
                    else if (!en.isIntersecting) en.target.classList.remove('is-in');
                });
            }, { threshold: [0, .2] });
            els.forEach((el) => io.observe(el));
        }

        section.classList.add('is-ready');
    }

    function initFormula() {
        const root = document.getElementById('gx-formula');
        if (!root) return;
        const terms = [...root.querySelectorAll('.gx-term')];
        const box = root.querySelector('.gx-fm-explain');
        const title = document.getElementById('gx-fm-title');
        const text = document.getElementById('gx-fm-text');
        if (!terms.length || !box || !title || !text) return;

        const INFO = {
            post:  ['Posterior — yang ingin kita cari', 'Peluang sebuah email adalah spam setelah kita membaca kata-katanya. Kelas dengan nilai tertinggi menjadi prediksi.'],
            like:  ['Likelihood — kebiasaan kata di kelas itu', 'Seberapa sering kata-kata tersebut muncul di email spam yang sudah kita punya. Kata seperti “free” dan “prize” muncul jauh lebih sering di spam.'],
            prior: ['Prior — peluang awal', 'Peluang sebuah email adalah spam sebelum membaca isinya sama sekali. Misalnya, kalau 4 dari 10 email adalah spam, prior spam-nya 40%.'],
            evid:  ['Evidence — seberapa umum kata itu', 'Seberapa sering kata tersebut muncul di semua email. Nilainya sama untuk setiap kelas, jadi saat membandingkan spam dan ham bagian ini bisa diabaikan.'],
        };
        let current = 0, timer = 0, manual = false, visible = false;

        function select(i) {
            current = i;
            const btn = terms[i];
            terms.forEach((b) => {
                const on = b === btn;
                b.classList.toggle('is-on', on);
                b.setAttribute('aria-pressed', on);
            });
            [title.textContent, text.textContent] = INFO[btn.dataset.t];

            box.style.setProperty('--tc', getComputedStyle(btn).getPropertyValue('--tc'));
            box.classList.remove('swap');
            void box.offsetWidth;
            box.classList.add('swap');
        }

        function sync() {
            const run = visible && !manual && !reduce && !document.hidden;
            if (run && !timer) {
                box.setAttribute('aria-live', 'off');
                timer = setInterval(() => select((current + 1) % terms.length), 4200);
            } else if (!run && timer) {
                clearInterval(timer);
                timer = 0;
            }
        }

        terms.forEach((btn, i) => btn.addEventListener('click', () => {
            manual = true;
            sync();
            box.setAttribute('aria-live', 'polite');
            select(i);
        }));
        document.addEventListener('visibilitychange', sync);
        select(0);

        if (hasIO) {
            new IntersectionObserver(([e]) => {
                visible = e.intersectionRatio >= .4;
                if (!e.isIntersecting) manual = false;
                sync();
            }, { threshold: [0, .4] }).observe(root);
        }
    }

    document.documentElement.classList.add('is-js');
    splitTitle();
    initReveal();
    initFormula();
})();
