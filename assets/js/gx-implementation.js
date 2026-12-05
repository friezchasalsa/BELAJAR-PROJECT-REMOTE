
(function () {
    'use strict';

    var section = document.getElementById('applications');
    if (!section) return;

    var $ = function (id) { return document.getElementById(id); };

    if (!section.closest('.is-js')) document.documentElement.classList.add('is-js');

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduce || !('IntersectionObserver' in window)) {
        section.classList.add('is-ready', 'is-in');
    } else {
        section.classList.add('is-ready');
        var io = new IntersectionObserver(function (entries) {
            if (entries.some(function (e) { return e.isIntersecting; })) {
                section.classList.add('is-in');
                io.disconnect();
            }
        }, { rootMargin: '0px 0px -15% 0px' });

        io.observe(section.querySelector('.gx-im-pipe') || section);
    }

    var copyBtn = $('gx-im-copy');
    var source = $('gx-im-source');
    var status = $('gx-im-copy-status');
    var copyTimer;

    function legacyCopy(text) {
        var area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) {  }
        area.remove();
        copyBtn.focus();
        return ok;
    }

    function copyDone(ok) {
        clearTimeout(copyTimer);
        copyBtn.textContent = ok ? 'Copied!' : 'Copy failed';
        copyBtn.classList.toggle('is-copied', ok);
        status.textContent = ok ? 'Code copied to clipboard.' : 'Copy failed. Select the code and copy it manually.';
        copyTimer = setTimeout(function () {
            copyBtn.textContent = 'Copy';
            copyBtn.classList.remove('is-copied');
            status.textContent = '';
        }, 2000);
    }

    if (copyBtn && source && status) {
        copyBtn.hidden = false;
        copyBtn.addEventListener('click', function () {
            var text = source.textContent;
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(text).then(
                    function () { copyDone(true); },
                    function () { copyDone(legacyCopy(text)); }
                );
            } else {
                copyDone(legacyCopy(text));
            }
        });
    }

    var play = $('gx-im-play');
    var form = $('gx-im-form');
    var input = $('gx-im-input');
    var out = $('gx-im-out');
    var label = $('gx-im-label-out');
    var pct = $('gx-im-pct');
    var bar = $('gx-im-bar');
    var hits = $('gx-im-hits');
    if (!(play && form && input && out && label && pct && bar && hits)) return;

    var WEIGHTS = {
        free: 0.8, won: 0.8, prize: 0.85, win: 0.9, winner: 1.1, cash: 1, claim: 1.1,
        reward: 0.9, urgent: 1, offer: 0.7, gift: 0.7, voucher: 0.9, click: 0.9,
        money: 0.8, congratulations: 1, now: 0.3, call: 0.2,
        meeting: -1.2, tomorrow: -0.8, report: -1, project: -0.9, study: -0.9,
        class: -0.8, lunch: -0.9, thanks: -0.7, schedule: -0.8, assignment: -1,
        team: -0.6, move: -0.3, we: -0.3
    };
    var has = Object.prototype.hasOwnProperty;

    function show(state, title, value, found) {
        out.classList.remove('is-spam', 'is-ham');
        if (state) out.classList.add(state);
        label.textContent = title;
        pct.textContent = value === null ? '—' : value + '%';
        bar.style.width = value === null ? '0' : value + '%';
        hits.textContent = '';
        found.forEach(function (word) {
            var li = document.createElement('li');
            li.textContent = word + (WEIGHTS[word] > 0 ? ' → spam' : ' → ham');
            hits.appendChild(li);
        });
    }

    function classify() {

        var tokens = input.value.toLowerCase().match(/\b\w\w+\b/g) || [];
        if (!tokens.length) return show('', 'Type a message first', null, []);

        var found = tokens.filter(function (word, i) {
            return has.call(WEIGHTS, word) && tokens.indexOf(word) === i;
        });
        if (!found.length) return show('', 'No known words', null, []);

        var score = found.reduce(function (sum, word) { return sum + WEIGHTS[word]; }, 0);
        var p = 1 / (1 + Math.exp(-score));
        var value = Math.min(99, Math.max(1, Math.round(p * 100)));
        var spam = p > 0.5;
        show(spam ? 'is-spam' : 'is-ham', spam ? 'Likely spam' : 'Likely ham', value, found);
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        classify();
    });

    section.querySelectorAll('.gx-im-examples button').forEach(function (btn) {
        btn.addEventListener('click', function () {
            input.value = btn.dataset.text;
            classify();
        });
    });

    play.hidden = false;
})();
