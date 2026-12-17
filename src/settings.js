const savedSettings = $('savedSettings');
const portable = document.documentElement.hasAttribute('data-portable');
const documentTemplate = portable ? document.documentElement.cloneNode(true) : null;
let game = JSON.parse(savedSettings.textContent) ?? structuredClone(defaults);
for (const sector of game.sectors) {
  const index = sector.audio?.defaultTrack;
  if (Number.isInteger(index)) sector.audio.src = defaults.sectors[index].audio.src;
}

let sequenceIndex = 0;
let nextSectorId = Math.max(...game.sectors.map((sector, i) => sector.id ?? i)) + 1;
let draft;
let exporting = false;
const settings = $('settings');
const form = $('settingsForm');
const overwriteSupported = window.isSecureContext && typeof window.showOpenFilePicker === 'function';
$('overwriteOption').hidden = !portable || !overwriteSupported;

function renderMain() {
  const heading = $('gameTitle');
  if (game.title === defaults.title) {
    const words = ['КОРПОРАТИВТІҢ', 'ЕҢ ҮЗДІК', 'БИШІСІ'];
    heading.replaceChildren(...words.map((word, i) => {
      const span = document.createElement('span');
      span.className = 'kz-logo-line kz-logo-' + ['top', 'middle', 'bottom'][i];
      span.textContent = word;
      return span;
    }));
  } else {
    const span = document.createElement('span');
    span.className = 'kz-logo-line custom-title';
    span.textContent = game.title;
    heading.replaceChildren(span);
    for (let size = 5.6; size > 1.4 && span.offsetHeight > heading.clientHeight; size -= .2) {
      span.style.fontSize = size + 'cqw';
    }
  }
  heading.setAttribute('aria-label', game.title);
  document.title = game.title === defaults.title ? game.title + ' — ' + defaults.year : game.title;
  const host = document.querySelector('.ram');
  if (host.childElementCount !== game.hostFrames.length || game.hostFrames.some((src, i) =>
    host.children[i].style.backgroundImage !== 'url("' + src + '")')) {
    showFrames(host, game.hostFrames, game.hostFrames.length === 1 ? game.title : 'Смокинг киген қошқар');
  } else if (game.hostFrames.length === 1) {
    host.setAttribute('aria-label', game.title);
  }
  draw();
}

function button(text, handler) {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = text;
  element.onclick = handler;
  return element;
}

function labeled(text, input) {
  const element = document.createElement('label');
  element.append(text + ' ', input);
  return element;
}

function fileData(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function mediaPicker(text, accept, description, setFile, reset) {
  const row = document.createElement('div');
  row.className = 'media-picker';
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = accept;
  const status = document.createElement('small');
  status.textContent = description;
  const label = labeled(text, input);
  label.append(status);
  const restore = button(reset.label, () => {
    reset.action();
    input.value = '';
    status.textContent = reset.description;
  });
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    const editing = draft;
    const fieldset = input.closest('fieldset');
    fieldset.disabled = true;
    $('close').disabled = $('saveGame').disabled = true;
    try {
      const url = await fileData(file);
      if (accept === 'image/*') {
        const image = new Image();
        image.src = url;
        await image.decode();
      }
      if (draft === editing) {
        setFile(file, url);
        status.textContent = file.name;
      }
    } catch {
      status.textContent = 'Файл ашылмады';
    } finally {
      fieldset.disabled = false;
      $('close').disabled = $('saveGame').disabled = false;
    }
  };
  row.append(label, restore);
  return row;
}

function renderSequence() {
  const sequence = $('sequence');
  sequence.replaceChildren();
  draft.sequence.forEach((sectorIndex, position) => {
    const item = document.createElement('li');
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Қадам ' + (position + 1));
    draft.sectors.forEach((sector, i) => select.add(new Option((i + 1) + '. ' + sector.title, i)));
    select.value = sectorIndex;
    select.onchange = () => { draft.sequence[position] = Number(select.value); };
    const move = direction => {
      const other = position + direction;
      [draft.sequence[position], draft.sequence[other]] = [draft.sequence[other], draft.sequence[position]];
      renderSequence();
    };
    const up = button('↑', () => move(-1));
    up.setAttribute('aria-label', 'Қадамды жоғары жылжыту');
    up.disabled = position === 0;
    const down = button('↓', () => move(1));
    down.setAttribute('aria-label', 'Қадамды төмен жылжыту');
    down.disabled = position === draft.sequence.length - 1;
    const remove = button('×', () => {
      draft.sequence.splice(position, 1);
      renderSequence();
    });
    remove.setAttribute('aria-label', 'Қадамды өшіру');
    remove.disabled = draft.sequence.length === 1;
    item.append(select, up, down, remove);
    sequence.append(item);
  });
}

function renderSectors() {
  $('tracks').replaceChildren();
  draft.sectors.forEach((sector, i) => {
    const card = document.createElement('div');
    card.className = 'sector-card';
    const title = document.createElement('input');
    title.type = 'text';
    title.required = true;
    title.maxLength = 80;
    title.value = sector.title;
    title.oninput = () => { sector.title = title.value; renderSequence(); };

    const offset = document.createElement('input');
    offset.type = 'number';
    offset.min = '0';
    offset.step = 'any';
    offset.disabled = !sector.audio;
    offset.value = sector.audio?.start ?? 0;
    offset.oninput = () => { sector.audio.start = Number(offset.value) || 0; };
    const audio = mediaPicker('Музыка', 'audio/*,.mp3,.wav,.m4a', sector.audio?.name ?? 'Үлгі ырғақ',
      (file, src) => {
        sector.audio = {name: file.name, title: file.name, src, start: 0};
        offset.value = 0;
        offset.disabled = false;
      }, {label: 'Музыканы өшіру', description: 'Үлгі ырғақ', action: () => {
        sector.audio = null;
        offset.value = 0;
        offset.disabled = true;
      }});
    const image = mediaPicker('Нәтиже суреті', 'image/*', sector.imageName ?? 'Қошқар',
      (file, src) => { sector.frames = [src]; sector.imageName = file.name; },
      {label: 'Қошқарды қайтару', description: 'Қошқар', action: () => {
        sector.frames = defaults.sectors[sector.design ?? i]?.frames ?? defaults.sectors[0].frames;
        delete sector.imageName;
      }});
    const remove = button('Секторды өшіру', () => {
      draft.sectors.splice(i, 1);
      draft.sequence = draft.sequence.filter(index => index !== i).map(index => index > i ? index - 1 : index);
      if (!draft.sequence.length) draft.sequence.push(0);
      renderSectors();
      renderSequence();
    });
    remove.disabled = draft.sectors.length === 1;
    card.append(labeled('Сектор ' + (i + 1) + ' атауы', title), audio, labeled('Әуеннің басы, сек.', offset), image, remove);
    $('tracks').append(card);
  });
}

function updateMode() {
  $('sequenceEditor').hidden = $('randomMode').checked;
  $('repeatOption').hidden = !$('randomMode').checked;
}

function openSettings() {
  if (spinning || exporting || draft) return;
  if ($('result').classList.contains('show')) back();
  draft = structuredClone(game);
  if (!draft.sequence.length) draft.sequence = draft.sectors.map((_, i) => i);
  $('titleInput').value = draft.title;
  $('randomMode').checked = draft.random;
  $('noRepeat').checked = draft.noRepeat;
  $('duration').value = draft.duration;
  $('exportStatus').textContent = '';
  $('hostImageInput').replaceChildren(mediaPicker('Басты экран суреті', 'image/*', draft.hostImageName ?? 'Қошқар',
    (file, src) => { draft.hostFrames = [src]; draft.hostImageName = file.name; },
    {label: 'Қошқарды қайтару', description: 'Қошқар', action: () => {
      draft.hostFrames = defaults.hostFrames;
      delete draft.hostImageName;
    }}));
  renderSectors();
  renderSequence();
  updateMode();
  settings.classList.add('show');
  document.body.classList.add('settings-open');
  $('screen').inert = true;
  settings.scrollTop = 0;
  $('titleInput').focus();
}

function closeSettings() {
  if (exporting || $('saveGame').disabled) return;
  draft = null;
  settings.classList.remove('show');
  document.body.classList.remove('settings-open');
  $('screen').inert = false;
  $('gear').focus();
}

function applySettings() {
  const titleInput = $('titleInput');
  titleInput.value = titleInput.value.trim();
  const titles = $('tracks').querySelectorAll('input[type=text]');
  titles.forEach(input => { input.value = input.value.trim(); });
  if (!form.reportValidity()) return false;
  draft.title = titleInput.value;
  draft.sectors.forEach((sector, i) => { sector.title = titles[i].value; });
  draft.random = $('randomMode').checked;
  draft.noRepeat = $('noRepeat').checked;
  draft.duration = Number($('duration').value);
  if (game.random !== draft.random || JSON.stringify(game.sequence) !== JSON.stringify(draft.sequence)) sequenceIndex = 0;
  if (JSON.stringify(game.sectors.map(({id}) => id)) !==
      JSON.stringify(draft.sectors.map(({id}) => id))) {
    used.clear();
    rot = 0;
  }
  if (!draft.noRepeat) used.clear();
  game = structuredClone(draft);
  renderMain();
  return true;
}

function portableHTML() {
  const clone = documentTemplate.cloneNode(true);
  const settings = structuredClone(game);
  for (const sector of settings.sectors) {
    const track = sector.audio;
    if (!track) continue;
    const index = defaults.sectors.findIndex(original => original.audio.src === track.src);
    if (index !== -1) {
      delete track.src;
      track.defaultTrack = index;
    }
  }
  clone.querySelector('#savedSettings').textContent = JSON.stringify(settings).replaceAll('<', '\\u003c');
  clone.querySelector('title').textContent = document.title;
  return '<!doctype html>\n' + clone.outerHTML;
}

function downloadGame(blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'bi-jarys.html';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

async function saveGame() {
  if (exporting || !applySettings()) return;
  const status = $('exportStatus');
  if (!portable) {
    status.textContent = 'HTML сақтау үшін dist/bi-jarys.html файлын ашыңыз.';
    return;
  }
  exporting = true;
  $('saveGame').disabled = true;
  $('close').disabled = true;
  try {
    let handle;
    if (overwriteSupported && $('overwrite').checked) {
      try {
        [handle] = await window.showOpenFilePicker({types: [{description: 'HTML', accept: {'text/html': ['.html', '.htm']}}]});
        const currentName = location.protocol === 'file:' ? decodeURIComponent(location.pathname.split('/').pop()) : null;
        if ((currentName && handle.name !== currentName) ||
            !(await (await handle.getFile()).slice(0, 512).text()).includes('data-portable="bi-jarys"')) {
          throw new Error('Choose the open game file');
        }
      } catch (error) {
        if (error.name === 'AbortError') {
          status.textContent = 'Файл таңдалмады.';
          return;
        }
        handle = undefined;
      }
    }
    const blob = new Blob([portableHTML()], {type: 'text/html;charset=utf-8'});
    if (handle) {
      try {
        const stream = await handle.createWritable();
        try {
          await stream.write(blob);
          await stream.close();
        } catch (error) {
          await stream.abort().catch(() => {});
          throw error;
        }
        status.textContent = 'HTML файлы жаңартылды.';
        return;
      } catch {
        // A denied write still leaves the download available.
      }
    }
    downloadGame(blob);
    status.textContent = 'Жаңартылған bi-jarys.html жүктелді.';
  } catch {
    status.textContent = 'HTML файлын сақтау мүмкін болмады.';
  } finally {
    exporting = false;
    $('saveGame').disabled = false;
    $('close').disabled = false;
  }
}

$('spin').onclick = spin;
$('back').onclick = back;
$('play').onclick = () => startRound(selected, true);
$('gear').onclick = openSettings;
$('reset').onclick = () => {
  if (spinning) return;
  back();
  sequenceIndex = 0;
  used.clear();
  rot = 0;
  draw();
};
$('full').onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.().catch(() => {});
};
$('randomMode').onchange = updateMode;
$('addSequence').onclick = () => { draft.sequence.push(0); renderSequence(); };
$('addSector').onclick = () => {
  const design = draft.sectors.length % defaults.sectors.length;
  const {theme, frames, bpm} = defaults.sectors[design];
  draft.sectors.push({id: nextSectorId++, title: 'Жаңа би', theme, frames, bpm, design, audio: null});
  renderSectors();
  renderSequence();
  $('tracks').lastElementChild.querySelector('input').focus();
};
$('cancelSettings').onclick = closeSettings;
$('saveGame').onclick = saveGame;
form.onsubmit = event => {
  event.preventDefault();
  if (!exporting && applySettings()) closeSettings();
};
document.addEventListener('keydown', event => {
  const editing = event.target instanceof Element && event.target.closest('input, select, textarea, [contenteditable]');
  if (!event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey && !editing &&
      (event.code === 'KeyG' || event.key.toLowerCase() === 'g')) {
    event.preventDefault();
    openSettings();
  }
  if (event.key === 'Escape') {
    if (draft) closeSettings();
    else if (!spinning) back();
  }
  if (event.code === 'Space' && !draft && !editing && !(event.target instanceof HTMLButtonElement)) {
    event.preventDefault();
    if ($('result').classList.contains('show')) back();
    else spin();
  }
});

startSnow();
renderMain();
document.fonts.ready.then(renderMain);
window.addEventListener('resize', () => { if (!spinning) renderMain(); });
