(function () {
  'use strict';
  var profile = window.zappatronicProfiles;
  var key = 'zappatronic-library-v1' + (profile && profile.id ? ':' + profile.id : '');
  var state = { favorites: [], recent: [] };
  var available = true;
  function validate(value) {
    if (!value || !Array.isArray(value.favorites) || !Array.isArray(value.recent) || value.favorites.length > 100 || value.recent.length > 100 || value.favorites.some(function (slug) { return typeof slug !== 'string' || !/^[a-z0-9_-]+$/i.test(slug); }) || value.recent.some(function (entry) { return !entry || typeof entry.slug !== 'string' || !/^[a-z0-9_-]+$/i.test(entry.slug) || !Number.isFinite(entry.time) || entry.time < 0; })) throw new Error('Invalid library data');
    return value;
  }
  try { state = validate(JSON.parse(localStorage.getItem(key) || '{"favorites":[],"recent":[]}')); } catch (error) { available = false; }
  function save() {
    if (!available) return false;
    try { localStorage.setItem(key, JSON.stringify(state)); return true; } catch (error) { return false; }
  }
  window.zappatronicLibrary = {
    key: key, state: state, validate: validate,
    favorite: function (slug) { var index = state.favorites.indexOf(slug); if (index < 0) { if (state.favorites.length >= 100) return false; state.favorites.push(slug); } else state.favorites.splice(index, 1); return save(); },
    played: function (slug) { state.recent = [{ slug: slug, time: Date.now() }].concat(state.recent.filter(function (entry) { return entry.slug !== slug; })).slice(0, 50); return save(); }
  };
  var requested = new URLSearchParams(location.search).get('game');
  if (requested && location.pathname.endsWith('/player.html')) {
    fetch('catalog.json').then(function (response) { if (!response.ok) throw new Error('Catalog unavailable'); return response.json(); }).then(function (catalog) {
      if (catalog.games.concat(catalog.apps).some(function (item) { return item.slug === requested; })) window.zappatronicLibrary.played(requested);
    }).catch(function () {});
  }
}());