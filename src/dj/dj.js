// DJ page: turns the inquiry form into an email in the visitor's own email app.
// Nothing is sent to any server.
(function () {
  var y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();

  var form = document.getElementById('inquiry');
  if (!form) return;
  var note = document.getElementById('inquiry-note');

  // Don't allow dates in the past
  var date = form.elements.date;
  if (date) date.min = new Date().toISOString().slice(0, 10);

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var f = form.elements;
    var name = f.name.value.trim();
    var contact = f.contact.value.trim();
    form.classList.add('was-validated');
    if (!name || !contact) {
      note.textContent = 'Please add your name and a phone number or email so I can reply.';
      note.classList.add('is-error');
      (name ? f.contact : f.name).focus();
      return;
    }
    var when = f.date.value
      ? new Date(f.date.value + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
      : 'not set yet';
    var type = f.type.value || 'Event';
    var lines = [
      'Hi DJ Koeble Effect,',
      '',
      "I'd like to check your availability.",
      '',
      'Name: ' + name,
      'Reach me at: ' + contact,
      'Event: ' + type,
      'Date: ' + when,
      'Venue / town: ' + (f.venue.value.trim() || '-'),
      'Guests: ' + (f.guests.value.trim() || '-'),
      '',
      f.message.value.trim()
    ];
    var subject = 'DJ inquiry: ' + type + (f.date.value ? ' on ' + when : '');
    window.location.href = 'mailto:' + form.dataset.email +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(lines.join('\n').trim());
    note.classList.remove('is-error');
    note.textContent = "Your email app should open with everything filled in. Just press send. If nothing opened, email " +
      form.dataset.email + ' or call/text ' + form.dataset.phone + '.';
  });
})();
