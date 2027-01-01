/* Top strip and bottom tabs of the inner pages.
   Scroll the current .th-nav chip into view (keeps fixed nav order; no CSS order). */
(function () {
  function scrollCurrentNavChip() {
    var nav = document.querySelector('nav.th-nav');
    if (!nav) return;
    var cur = nav.querySelector('[aria-current="page"], .chip.on');
    if (!cur || typeof cur.scrollIntoView !== 'function') return;
    try {
      /* nearest stays inside the nav scroller. center also scrolls the page
         and hides the first chips on a narrow screen. */
      cur.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    } catch (e) {
      cur.scrollIntoView(false);
    }
  }

  /* The same four doors at the bottom of every phone screen: workout, exercises,
     week, journal. index.html has them in its own header (#hv-nav). The addresses
     follow this script's own, so /TrainerHub/ and /frontend/ both work. */
  var TABS = [
    { to: './', name: 'אימון', icon: '<path d="M3 9v6M6.5 6.5v11M17.5 6.5v11M21 9v6M6.5 12h11"/>', on: /^$/ },
    { to: './#moves', name: 'תרגילים', icon: '<circle cx="13" cy="4.6" r="2.2"/><path d="M13 8.5l-4 3.6 4 2.6-1 6M9 12.1l-4-.6M13 9l3.4 3.4 3.4-.8"/>', on: /\/(library|exercises)(\.html)?$/ },
    { to: './weekly.html', name: 'שבוע', icon: '<path d="M4 6h16v14H4zM4 10.5h16M8.5 3.5V7M15.5 3.5V7"/>', on: /\/weekly(\.html)?$/ },
    { to: './journal.html', name: 'יומן', icon: '<path d="M6 3.5h12v17H6zM9.5 8h5M9.5 12h5M9.5 16h3"/>', on: /\/journal(\.html)?$/ }
  ];
  var script = document.currentScript;

  function addTabs() {
    var top = document.querySelector('nav.th-nav');
    if (!top || !script || !script.src || document.getElementById('hv-nav')) return;
    var root = new URL('../', script.src).href;
    var tabs = document.createElement('nav');
    tabs.className = 'th-tabs no-print';
    tabs.setAttribute('aria-label', 'תפריט ראשי');
    tabs.innerHTML = TABS.map(function (tab) {
      var here = tab.on.test(location.pathname) ? ' aria-current="page"' : '';
      return '<a href="' + new URL(tab.to, root).href + '"' + here + '><svg viewBox="0 0 24 24" aria-hidden="true">' + tab.icon + '</svg>' + tab.name + '</a>';
    }).join('');
    document.body.appendChild(tabs);
    document.body.classList.add('has-th-tabs');
  }

  function start() {
    addTabs();
    scrollCurrentNavChip();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
