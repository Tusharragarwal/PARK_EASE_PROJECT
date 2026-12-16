(function (root) {
  const HOUR = 3600000, KEY = 'parkease.reservations';
  const SLOTS = ['A', 'B', 'C'].flatMap(r => [1, 2, 3, 4, 5, 6].map(n => r + n));
  const charge = (rate, hours) => rate * hours;
  const overlaps = (s1, h1, s2, h2) => s1 < s2 + h2 * HOUR && s2 < s1 + h1 * HOUR;
  const search = (list, q) => list.filter(f =>
    (!q.location || f.location.toLowerCase().includes(q.location.trim().toLowerCase())) &&
    (!q.type || f.types.includes(q.type)));
  const taken = (res, fid, start, hours) =>
    res.filter(r => r.facilityId === fid && overlaps(start, hours, r.start, r.hours)).map(r => r.slot);
  function validate(i, now) {
    if (!i.name || !i.name.trim() || !i.plate || !i.plate.trim() || !i.slot) return 'Enter your name, vehicle number and a slot.';
    if (!Number.isFinite(i.start)) return 'Select an arrival date and time.';
    if (i.start <= now) return 'Arrival must be in the future.';
    if (!(i.hours > 0)) return 'Duration must be more than 0 hours.';
    return '';
  }
  function reserve(res, f, i, now) {
    const error = validate(i, now);
    if (error) return { error };
    if (taken(res, f.id, i.start, i.hours).includes(i.slot)) return { error: 'Slot ' + i.slot + ' is already reserved for that time.' };
    const reservation = {
      ref: 'PE-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase(),
      facilityId: f.id, facility: f.name, slot: i.slot, vehicle: i.type || 'Car', plate: i.plate.trim(),
      customer: i.name.trim(), start: i.start, hours: i.hours, rate: f.rate, total: charge(f.rate, i.hours)
    };
    return { reservation, list: res.concat(reservation) };
  }
  const cancel = (res, ref) => res.filter(r => r.ref !== ref);
  function load(store) {
    try {
      const d = JSON.parse(store.getItem(KEY) || '[]');
      return Array.isArray(d) ? d.filter(r => r && r.ref && Number.isFinite(r.start) && r.hours > 0) : [];
    } catch (e) { return []; }
  }
  const save = (store, res) => store.setItem(KEY, JSON.stringify(res));
  const L = { SLOTS, charge, overlaps, search, taken, validate, reserve, cancel, load, save };
  if (typeof module !== 'undefined') module.exports = L; else root.ParkLogic = L;
})(this);