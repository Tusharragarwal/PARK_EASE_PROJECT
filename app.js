(async function () {

  const $ = id => document.getElementById(id), L = window.ParkLogic;

  const facilities = await (await fetch('facilities.json')).json();

  let reservations = L.load(localStorage), current = null, chosen = null, start = NaN, hours = 0;

  const msg = (t, ok) => { $('msg').textContent = t; $('msg').className = ok ? 'ok' : 'err'; };

  const interval = () => { start = Date.parse($('date').value); hours = Number($('hours').value); return Number.isFinite(start) && hours > 0; };

  function summary() {

    const ok = hours > 0;

    $('s-fac').textContent = current ? current.name : '-';

    $('s-slot').textContent = chosen || '-';

    $('s-veh').textContent = $('type').value;

    $('s-dur').textContent = ok ? hours + ' hours' : '-';

    $('s-rate').textContent = current ? '₹' + current.rate : '-';

    $('s-total').textContent = current && ok ? '₹' + L.charge(current.rate, hours) : '₹0';

  }

  function find() {

    const ok = interval();

    const list = L.search(facilities, { location: $('loc').value, type: $('type').value });

    $('results').innerHTML = list.length ? '' : '<p>No parking found. Try another location or vehicle type.</p>';

    list.forEach(f => {

      const free = L.SLOTS.length - (ok ? L.taken(reservations, f.id, start, hours).length : 0);

      const d = document.createElement('div'); d.className = 'card';

      d.innerHTML = '<div class="ctop"><span class="pbox">P</span><div><h3>' + f.name + '</h3><p>' + f.location + ' | ' + free + ' slots available</p></div></div><div class="cbot"><strong>₹' + f.rate + '/hr</strong></div>';

      const b = document.createElement('button'); b.textContent = free ? 'Select slot' : 'Full'; b.disabled = !free;

      b.onclick = () => { current = f; chosen = null; slots(); $('slotpanel').hidden = false; };

      d.lastChild.appendChild(b); $('results').appendChild(d);

    });

  }

  function slots() {

    if (!current) return;

    const t = interval() ? L.taken(reservations, current.id, start, hours) : [];

    $('slots').innerHTML = '';

    L.SLOTS.forEach(s => {

      const b = document.createElement('button'); b.type = 'button'; b.textContent = s;

      b.className = t.includes(s) ? 'occ' : s === chosen ? 'sel' : 'free'; b.disabled = t.includes(s);

      b.setAttribute('aria-label', 'Slot ' + s + (t.includes(s) ? ' occupied' : ' available'));

      b.onclick = () => { chosen = s; slots(); }; $('slots').appendChild(b);

    });

    summary();

  }

  function mine() {

    const ul = $('reslist'); ul.innerHTML = '';

    if (!reservations.length) { ul.innerHTML = '<li>No reservations yet. Find parking to make one.</li>'; return; }

    reservations.forEach(r => {

      const li = document.createElement('li');

      li.textContent = r.ref + ' | ' + r.facility + ' | slot ' + r.slot + ' | ' + new Date(r.start).toLocaleString() + ' | ' + r.hours + ' h | ₹' + r.total + ' ';

      const b = document.createElement('button'); b.textContent = 'Cancel';

      b.onclick = () => { if (confirm('Cancel reservation ' + r.ref + '?')) { reservations = L.cancel(reservations, r.ref); L.save(localStorage, reservations); mine(); slots(); find(); msg('Reservation cancelled. Slot released.', true); } };

      li.appendChild(b); ul.appendChild(li);

    });

  }

  $('search').onsubmit = e => { e.preventDefault(); find(); slots(); };

  $('type').onchange = summary;

  $('confirm').onclick = () => {

    if (!current || !chosen) return msg('Select a facility and a slot first.');

    interval();

    const r = L.reserve(reservations, current, { slot: chosen, start, hours, name: $('cname').value, plate: $('plate').value, type: $('type').value }, Date.now());

    if (r.error) return msg(r.error);

    reservations = r.list; L.save(localStorage, reservations); const x = r.reservation;

    msg('Confirmed. Ref ' + x.ref + ': ' + x.facility + ', slot ' + x.slot + ', ' + new Date(x.start).toLocaleString() + ', ' + x.hours + ' h, ' + x.plate + ', total ₹' + x.total, true);

    chosen = null; slots(); mine(); find();

  };

  const route = () => {

    const h = (location.hash || '#home').slice(1), v = ['mine', 'about'].includes(h) ? h : 'home';

    document.querySelectorAll('main > section').forEach(s => s.hidden = s.id !== v);

    if (h === 'find') $('find').scrollIntoView();

  };

  window.onhashchange = route; route(); $('version').textContent = 'v1.0.0'; summary(); find(); mine();

})();
 