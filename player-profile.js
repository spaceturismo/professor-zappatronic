(function () {
  var id = null;
  try {
    var state = JSON.parse(localStorage.getItem('zappatronic-profiles-v1') || '{}');
    if (Array.isArray(state.profiles) && state.profiles.some(function (profile) { return profile.id === state.active && /^[a-z0-9-]+$/i.test(profile.id); })) id = state.active;
  } catch (error) {}
  window.zappatronicProfiles = { id: id };
}());