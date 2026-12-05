(() => {
    'use strict';
    const ID = 'gx-goo-detail';
    const inject = () => {
        if (document.getElementById(ID)) return;
        document.body.insertAdjacentHTML('beforeend',
            '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">' +
            '<defs><filter id="' + ID + '" x="-10%" y="-40%" width="120%" height="180%" color-interpolation-filters="sRGB">' +
            '<feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur"/>' +
            '<feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" result="goo"/>' +
            '<feComposite in="SourceGraphic" in2="goo" operator="atop"/>' +
            '</filter></defs></svg>');
        const goo = document.querySelector('.gx-goo');
        if (goo) goo.classList.add('gx-goo-detail');
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inject);
    else inject();
})();
