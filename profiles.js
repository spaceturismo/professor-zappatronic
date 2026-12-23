(function () {
  'use strict';

  var storageKey = 'zappatronic-profiles-v1';
  var guestRatingKey = 'zappatronic-game-ratings-v1';
  var control = document.getElementById('profile-control');
  var select = document.getElementById('profile-select');
  var dialog = document.getElementById('profile-dialog');
  var status = document.getElementById('profile-status');
  var nameInput = document.getElementById('profile-name');
  var state = { active: null, profiles: [] };
  var available = true;

  try {
    var stored = localStorage.getItem(storageKey);
    if (stored) {
      state = JSON.parse(stored);
      if (!state || !Array.isArray(state.profiles) || state.profiles.length > 20 ||
          state.profiles.some(function (profile) {
            return !profile || typeof profile.id !== 'string' || !/^[a-z0-9-]+$/i.test(profile.id) ||
              typeof profile.name !== 'string' || !profile.name.trim() || profile.name.length > 32;
          }) || new Set(state.profiles.map(function (profile) { return profile.id; })).size !== state.profiles.length ||
          (state.active !== null && !state.profiles.some(function (profile) { return profile.id === state.active; }))) {
        throw new Error('Invalid profile data');
      }
    }
    var probe = storageKey + '-probe';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
  } catch (error) {
    available = false;
    state = { active: null, profiles: [] };
  }

  function ratingKey(id) { return id ? guestRatingKey + ':' + id : guestRatingKey; }
  window.zappatronicProfiles = { ratingKey: ratingKey(state.active), id: state.active };

  function save(next) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      window.location.reload();
    } catch (error) {
      status.textContent = 'Profile could not be saved. Browser storage is unavailable or full.';
      select.value = state.active || '';
    }
  }

  var guest = document.createElement('option');
  guest.value = '';
  guest.textContent = 'Guest';
  select.appendChild(guest);
  state.profiles.forEach(function (profile) {
    var option = document.createElement('option');
    option.value = profile.id;
    option.textContent = profile.name;
    select.appendChild(option);
  });
  select.value = state.active || '';
  select.disabled = !available;
  control.hidden = false;
  var active = state.profiles.find(function (profile) { return profile.id === state.active; });
  document.getElementById('profile-current').textContent = (active ? active.name : 'Guest') + ' | This browser only';
  if (!available) status.textContent = 'Profiles unavailable: browser storage is blocked or saved profile data is invalid.';
  document.getElementById('profile-create').querySelector('button').disabled = !available;
  document.getElementById('profile-delete').disabled = !active || !available;
  document.getElementById('profile-guest').disabled = !active || !available;

  document.getElementById('profile-manage').addEventListener('click', function () { dialog.showModal(); });
  document.getElementById('profile-close').addEventListener('click', function () { dialog.close(); });
  select.addEventListener('change', function () {
    save({ active: select.value || null, profiles: state.profiles });
  });
  document.getElementById('profile-guest').addEventListener('click', function () {
    save({ active: null, profiles: state.profiles });
  });
  document.getElementById('profile-create').addEventListener('submit', function (event) {
    event.preventDefault();
    if (!available) return;
    var name = nameInput.value.trim();
    if (!name || name.length > 32) { status.textContent = 'Enter a name between 1 and 32 characters.'; return; }
    if (state.profiles.length >= 20) { status.textContent = 'This browser already has 20 profiles.'; return; }
    if (state.profiles.some(function (profile) { return profile.name.toLowerCase() === name.toLowerCase(); })) {
      status.textContent = 'A profile with that name already exists.';
      return;
    }
    var id = crypto.randomUUID();
    save({ active: id, profiles: state.profiles.concat([{ id: id, name: name }]) });
  });
  document.getElementById('profile-delete').addEventListener('click', function () {
    if (!active || !available || !window.confirm('Delete ' + active.name + ' and their site ratings, favorites and history from this browser?')) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ active: null, profiles: state.profiles.filter(function (profile) { return profile.id !== active.id; }) }));
      localStorage.removeItem(ratingKey(active.id));
      localStorage.removeItem('zappatronic-library-v1:' + active.id);
      window.location.reload();
    } catch (error) { status.textContent = 'Profile deletion could not be completed.'; }
  });
  window.addEventListener('storage', function (event) {
    if (event.key === storageKey || event.key === null) window.location.reload();
  });
  document.getElementById('profile-export').addEventListener('click', function () {
    try {
      var data = { version: 1, name: active ? active.name : 'Guest', ratings: JSON.parse(localStorage.getItem(ratingKey(state.active)) || '{}'), library: window.zappatronicLibrary.state };
      var url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      var link = document.createElement('a'); link.href = url; link.download = 'zappatronic-profile.json'; link.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    } catch (error) { status.textContent = 'Profile export failed.'; }
  });
  document.getElementById('profile-import').disabled = !available;
  document.getElementById('profile-import').addEventListener('change', async function (event) {
    var file = event.target.files[0];
    try {
      if (!available || !file || file.size > 100000 || state.profiles.length >= 20) throw new Error('Import unavailable or file too large');
      var data = JSON.parse(await file.text());
      if (data.version !== 1 || typeof data.name !== 'string' || !data.name.trim() || data.name.length > 32 || !data.ratings || Array.isArray(data.ratings) || typeof data.ratings !== 'object' || Object.keys(data.ratings).some(function (slug) { return !/^[a-z0-9_-]+$/i.test(slug) || !Number.isInteger(data.ratings[slug]) || data.ratings[slug] < 1 || data.ratings[slug] > 5; })) throw new Error('Invalid profile file');
      var library = window.zappatronicLibrary.validate(data.library);
      var id = crypto.randomUUID();
      var name = data.name.slice(0, 21) + ' (imported)';
      localStorage.setItem(ratingKey(id), JSON.stringify(data.ratings));
      localStorage.setItem('zappatronic-library-v1:' + id, JSON.stringify(library));
      save({ active: id, profiles: state.profiles.concat([{ id: id, name: name }]) });
    } catch (error) { status.textContent = 'Import failed: ' + error.message; }
    event.target.value = '';
  });
}());