import { formatTime, moods, surveyQuestions, trackLength } from './catalog.js';

const byId = (id) => document.getElementById(id);
const main = byId('main');
const picker = [...main.children];
const player = byId('player');
const audio = byId('audio');
const seek = byId('seek');
const survey = byId('survey');
const form = byId('survey-form');
const status = byId('survey-status');
const exit = byId('exit');

let mood;
let sessionId;
let currentIndex = -1;
let surveyPending = false;

function makeSessionId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('');
}

function focusHeading() {
  const heading = main.querySelector('h1');
  heading.tabIndex = -1;
  heading.focus();
}

function art(className = '') {
  return `<span class="art art-${mood} ${className}" aria-hidden="true"><i></i></span>`;
}

function renderLibrary(showAll = false, moveFocus = false) {
  const library = moods[mood];
  const view = byId('library-view');
  const trackButtons = library.tracks.map((track, index) => `
    <li>
      <button class="track" type="button" data-track="${index}">
        ${art(`cover cover-${index}`)}
        <span class="track-info"><strong>${track.title}</strong><span>${track.style}</span></span>
        <span class="track-time">${formatTime(trackLength(track))}</span>
        <span class="track-play" aria-hidden="true">▶</span>
      </button>
    </li>`).join('');

  if (showAll) {
    view.innerHTML = `<section><h1 class="list-heading">All tracks</h1><ul class="tracks track-list">${trackButtons}</ul></section>`;
  } else {
    const first = library.tracks[0];
    const tracks = mood === 'depressed'
      ? `<div class="one-track"><strong>${first.title}</strong><span>${first.style} · ${formatTime(trackLength(first))}</span></div>`
      : `<ul class="tracks ${mood === 'happy' ? 'track-cards' : 'track-list'}">${trackButtons}</ul>`;

    view.innerHTML = `
      <header class="hero">
        <div class="hero-copy">
          <p class="mood-tag">${library.label}</p>
          <h1>${library.title}</h1>
          <p>${library.description}</p>
          <button class="hero-play" type="button" data-track="0"><span aria-hidden="true">▶</span> ${library.start}</button>
        </div>
        ${art('hero-art')}
      </header>
      <section class="library-section">
        <h2>${library.section}</h2>
        ${tracks}
      </section>`;
  }

  const selected = byId(showAll ? 'all-tracks' : 'featured');
  const other = byId(showAll ? 'featured' : 'all-tracks');
  selected.setAttribute('aria-current', 'page');
  other.removeAttribute('aria-current');
  updatePlayer();
  if (moveFocus) focusHeading();
}

function beginSession(choice) {
  mood = choice;
  sessionId = makeSessionId();
  document.body.dataset.mood = mood;
  main.className = 'library-main';
  main.replaceChildren(byId('library-template').content.cloneNode(true));
  byId('featured').textContent = moods[mood].navigation;
  byId('featured').addEventListener('click', () => renderLibrary(false, true));
  byId('all-tracks').addEventListener('click', () => renderLibrary(true, true));
  exit.hidden = false;
  player.hidden = false;
  renderLibrary(false, true);
}

function updatePlayer() {
  const track = moods[mood]?.tracks[currentIndex];
  const playing = !audio.paused && !audio.ended;
  byId('track-title').textContent = track?.title ?? 'Choose a track';
  byId('track-detail').textContent = track?.style ?? '';
  byId('player-art').className = track ? `player-art art art-${mood} cover-${currentIndex}` : 'player-art';
  byId('toggle').setAttribute('aria-label', playing ? 'Pause' : 'Play');
  byId('toggle').firstElementChild.textContent = playing ? 'Ⅱ' : '▶';
  byId('previous').disabled = currentIndex <= 0;
  byId('next').disabled = !track || currentIndex >= moods[mood].tracks.length - 1;
  for (const button of main.querySelectorAll('.track')) {
    const current = Number(button.dataset.track) === currentIndex;
    button.classList.toggle('current', current);
    button.querySelector('.track-play').textContent = current && playing ? 'Ⅱ' : '▶';
    if (current) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
  updatePosition();
}

function updatePosition() {
  const ready = Number.isFinite(audio.duration) && audio.duration > 0;
  seek.disabled = !ready;
  seek.max = ready ? audio.duration : 1;
  seek.value = ready ? audio.currentTime : 0;
  byId('elapsed').textContent = formatTime(ready ? audio.currentTime : 0);
  byId('duration').textContent = formatTime(ready ? audio.duration : 0);
}

async function playTrack(index) {
  const track = moods[mood]?.tracks[index];
  if (!track || survey.open) return;
  const message = byId('audio-message');
  message.hidden = true;
  if (currentIndex !== index) {
    currentIndex = index;
    audio.src = `/audio/${track.id}.wav`;
  }
  const source = audio.src;
  try {
    await audio.play();
  } catch (error) {
    if (error.name !== 'AbortError' && audio.src === source && !survey.open) {
      message.textContent = 'This track couldn’t play. Try again or choose another track.';
      message.hidden = false;
    }
  }
  updatePlayer();
}

function toggleTrack(index) {
  if (index === currentIndex && !audio.paused) audio.pause();
  else playTrack(index);
}

for (const button of main.querySelectorAll('[data-mood]')) {
  button.addEventListener('click', () => beginSession(button.dataset.mood));
}
main.addEventListener('click', (event) => {
  const button = event.target.closest('[data-track]');
  if (button?.matches('.hero-play')) playTrack(Number(button.dataset.track));
  else if (button) toggleTrack(Number(button.dataset.track));
});
byId('toggle').addEventListener('click', () => toggleTrack(Math.max(currentIndex, 0)));
byId('previous').addEventListener('click', () => playTrack(currentIndex - 1));
byId('next').addEventListener('click', () => playTrack(currentIndex + 1));
seek.addEventListener('input', () => { audio.currentTime = Number(seek.value); });
for (const event of ['play', 'pause', 'loadedmetadata', 'emptied']) {
  audio.addEventListener(event, updatePlayer);
}
audio.addEventListener('timeupdate', updatePosition);
audio.addEventListener('ended', () => {
  if (mood === 'excited' && currentIndex < moods[mood].tracks.length - 1) playTrack(currentIndex + 1);
  else updatePlayer();
});

byId('ratings').innerHTML = surveyQuestions.map(({ id, text, low, high }) => `
  <fieldset>
    <legend>${text}</legend>
    <div class="rating-options">${[1, 2, 3, 4, 5].map((value) => `
      <label>
        <input type="radio" name="${id}" value="${value}" ${value === 1 ? 'required' : ''}
          aria-label="${value}${value === 1 ? `, ${low}` : value === 5 ? `, ${high}` : ''}">
        <span aria-hidden="true">${value}</span>
      </label>`).join('')}</div>
    <div class="rating-labels" aria-hidden="true"><span>${low}</span><span>${high}</span></div>
  </fieldset>`).join('');

exit.addEventListener('click', () => {
  audio.pause();
  survey.showModal();
  byId('survey-title').tabIndex = -1;
  byId('survey-title').focus();
});

function finishSession(submitted) {
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  currentIndex = -1;
  mood = undefined;
  sessionId = undefined;
  delete document.body.dataset.mood;
  player.hidden = true;
  exit.hidden = true;
  survey.close();
  form.reset();
  status.hidden = true;
  main.className = 'finished-main';
  main.innerHTML = `
    <h1>${submitted ? 'Thanks for sharing.' : 'Session ended.'}</h1>
    ${submitted ? '<p>Your answers have been saved.</p>' : ''}
    <button class="primary-button" id="restart" type="button">Back to mood picker</button>`;
  byId('restart').addEventListener('click', () => {
    main.className = 'picker-main';
    main.replaceChildren(...picker);
    focusHeading();
  });
  focusHeading();
}

byId('skip').addEventListener('click', () => finishSession(false));
survey.addEventListener('cancel', (event) => {
  event.preventDefault();
  if (!surveyPending) finishSession(false);
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (surveyPending) return;
  const fields = new FormData(form);
  const ratings = Object.fromEntries(surveyQuestions.map(({ id }) => [id, Number(fields.get(id))]));
  const payload = { session_id: sessionId, mood, ...ratings, comment: fields.get('comment') };
  const buttons = [...form.querySelectorAll('button')];
  surveyPending = true;
  buttons.forEach((button) => { button.disabled = true; });
  status.textContent = 'Saving your answers…';
  status.hidden = false;
  try {
    const response = await fetch('/api/responses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error('Could not save the response');
    finishSession(true);
  } catch {
    status.textContent = 'We couldn’t confirm that your answers were saved. You can try again.';
  } finally {
    surveyPending = false;
    buttons.forEach((button) => { button.disabled = false; });
  }
});
