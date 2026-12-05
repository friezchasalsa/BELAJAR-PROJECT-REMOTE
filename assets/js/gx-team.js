(function () {
    'use strict';

    var root = document.getElementById('team');
    if (!root) return;

    var stage = root.querySelector('.gx-tm-stage');
    var triggers = root.querySelectorAll('.gx-tm-name');
    var panels = root.querySelectorAll('.gx-tm-panel');
    if (!stage || !triggers.length || !panels.length) return;

    var activeTrigger = null;
    var activePanel = null;

    function reset() {
        Array.prototype.forEach.call(panels, function (p) { p.classList.remove('is-open'); });
        Array.prototype.forEach.call(triggers, function (t) { t.setAttribute('aria-expanded', 'false'); });
        stage.classList.remove('is-open');
    }

    function open(trigger) {
        var panel = document.getElementById(trigger.getAttribute('aria-controls'));
        if (!panel) return;

        reset();
        panel.classList.add('is-open');
        stage.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
        activeTrigger = trigger;
        activePanel = panel;
        panel.focus({ preventScroll: true });
    }

    function close(restoreFocus) {
        if (!activePanel) return;
        var trigger = activeTrigger;

        reset();
        activePanel = null;
        activeTrigger = null;
        if (restoreFocus) trigger.focus({ preventScroll: true });
    }

    Array.prototype.forEach.call(triggers, function (trigger) {
        trigger.addEventListener('click', function () { open(trigger); });
    });

    Array.prototype.forEach.call(root.querySelectorAll('.gx-tm-close'), function (btn) {
        btn.addEventListener('click', function () { close(true); });
    });


    document.addEventListener('click', function (e) {
        if (!activePanel || activePanel.contains(e.target)) return;
        if (activeTrigger.contains(e.target)) return;

        // kalau yang diklik link/tombol lain (mis. navbar), jangan rebut fokusnya
        var interactive = e.target.closest('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])');
        close(!interactive);
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && activePanel) {
            e.preventDefault();
            close(true);
        }
    });

    document.documentElement.classList.add('is-js');
    root.classList.add('is-ready');
    requestAnimationFrame(function () {
        requestAnimationFrame(function () { root.classList.add('is-live'); });
    });
})();
