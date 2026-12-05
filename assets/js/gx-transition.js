(() => {
    'use strict';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const items = [...document.querySelectorAll('[data-gx-tr]')]
        .map((s) => ({ s, c: s.querySelector(':scope > .container'), mode: s.dataset.gxTr || 'zoom', on: false }))
        .filter((o) => o.c);
    if (!items.length) return;

    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    let ticking = false;

    function apply() {
        ticking = false;
        const vh = innerHeight;
        for (const o of items) {
            const r = o.s.getBoundingClientRect();
            if (r.bottom < -vh * .5 || r.top > vh * 1.5) { if (o.on) clear(o); continue; }

            const e = ease(clamp((vh - r.top) / (vh * .75), 0, 1));
            const x = ease(clamp((vh - r.bottom) / (vh * .75), 0, 1));
            if (e >= .999 && x <= .001) { if (o.on) clear(o); continue; }

            let sc = 1, ty = 0;
            if (o.mode === 'zoom') { sc = (.93 + .07 * e) * (1 - .06 * x); ty = (1 - e) * 50 + x * vh * .2; }
            else if (o.mode === 'rise') { sc = 1 - .03 * x; ty = (1 - e) * 140 + x * vh * .15; }
            else { ty = 0; }

            const st = o.c.style;
            st.willChange = 'transform, opacity';
            st.transformOrigin = x > 0 ? '50% 100%' : '50% 0%';
            st.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
            st.opacity = (e * (1 - .88 * x)).toFixed(3);
            o.on = true;
        }
    }
    function clear(o) {
        const st = o.c.style;
        st.transform = st.opacity = st.willChange = st.transformOrigin = '';
        o.on = false;
    }
    const tick = () => { if (!ticking) { ticking = true; requestAnimationFrame(apply); } };

    addEventListener('scroll', tick, { passive: true });
    addEventListener('resize', tick);
    addEventListener('load', tick);
    tick();
})();
