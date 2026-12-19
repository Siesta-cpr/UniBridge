const checklist = [
  'Выбери программу и проверь сроки подачи на официальном сайте вуза.',
  'Уточни требования к документам, языку обучения и экзаменам.',
  'Проверь визовые правила и варианты жилья и страховки.',
];

const catalog = document.querySelector('#catalog');
const countryDialog = document.querySelector('#country');
const account = document.querySelector('#account');
const search = document.querySelector('#country-search');
const catalogResults = document.querySelector('#catalog-results');
const saveButton = document.querySelector('#save-country');
const saveStatus = document.querySelector('#save-status');
const storageKey = 'unibridge.savedCountries';
let selectedCountry;
let saved = [];

try {
  const values = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
  if (Array.isArray(values)) saved = values.filter(id => countries.some(country => country.id === id));
} catch {
  // The catalog remains usable when storage is disabled.
}

function counted(number, one, few, many) {
  const teen = number % 100 >= 11 && number % 100 <= 14;
  const last = number % 10;
  return number + ' ' + (!teen && last === 1 ? one : !teen && last >= 2 && last <= 4 ? few : many);
}

function countryButton(country) {
  const photo = countryPhotos[country.id];
  const button = element('button', '', 'country-card');
  button.type = 'button';
  button.dataset.country = country.id;
  const image = element('img', '');
  image.src = 'image/country-thumbs/' + country.id + '.webp';
  image.alt = ''; // The city and country are already in the button's name.
  image.style.objectPosition = photo.position;
  image.loading = 'lazy';
  const face = element('span', '', 'destination-card-face');
  face.append(image);
  const city = element('span', photo.city, 'destination-city');
  const title = element('strong', country.name, 'destination-name');
  const count = universities.filter(uni => uni.country === country.id).length;
  const foot = element('span', counted(count, 'вуз', 'вуза', 'вузов'), 'destination-card-foot');
  const arrow = element('span', '→');
  arrow.setAttribute('aria-hidden', 'true');
  foot.append(arrow);
  const copy = element('span', '', 'destination-card-copy');
  copy.append(city, title, foot);
  button.append(face, copy);
  button.addEventListener('click', () => showCountry(country));
  return button;
}

function renderCatalog() {
  const query = search.value.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е');
  const matches = countries.filter(country => [country.name, countryPhotos[country.id].city, country.aliases].join(' ').toLocaleLowerCase('ru').replaceAll('ё', 'е').includes(query));
  catalogResults.replaceChildren(...matches.map(country => countryButton(country)));
  document.querySelector('#catalog-status').textContent = matches.length ? '' : 'По этому запросу ничего не найдено.';
}

function renderAccount() {
  const list = document.querySelector('#saved-list');
  const matches = countries.filter(country => saved.includes(country.id));
  list.replaceChildren(...matches.map(country => countryButton(country)));
  if (!matches.length) list.textContent = 'Пока нет сохранённых направлений.';
}

function openDialog(dialog) {
  document.querySelector('dialog[open]')?.close();
  dialog.showModal();
}

function showCatalog() {
  search.value = '';
  renderCatalog();
  openDialog(catalog);
  search.focus();
}

function showCountry(country) {
  selectedCountry = country;
  const photo = countryPhotos[country.id];
  const memberUniversities = universities.filter(uni => uni.country === country.id);
  const programCount = memberUniversities.reduce((sum, uni) => sum + uni.programs.length, 0);
  const title = document.querySelector('#country-title');
  title.textContent = country.name;
  countryDialog.dataset.country = country.id;
  document.querySelector('#country-number').textContent =
    String(countries.indexOf(country) + 1).padStart(2, '0') + ' / ' + String(countries.length).padStart(2, '0');
  document.querySelector('#country-stats').textContent =
    counted(memberUniversities.length, 'вуз', 'вуза', 'вузов') + ' · ' + counted(programCount, 'программа', 'программы', 'программ');
  const image = document.querySelector('#country-photo');
  image.src = 'image/' + country.id + '.webp';
  image.alt = photo.alt;
  image.style.objectPosition = photo.position;
  document.querySelector('#country-caption').textContent = photo.city + ' · ' + photo.caption;
  document.querySelector('#country-description').textContent = country.description;
  saveStatus.textContent = '';
  updateSaveButton();
  openDialog(countryDialog);
  title.focus({ preventScroll: true });
  countryDialog.scrollTop = 0;
}

function updateSaveButton() {
  saveButton.textContent = saved.includes(selectedCountry.id) ? 'Убрать из сохранённых' : 'Сохранить направление';
}

saveButton.addEventListener('click', () => {
  const id = selectedCountry.id;
  const wasSaved = saved.includes(id);
  const updated = wasSaved ? saved.filter(value => value !== id) : [...saved, id];
  try {
    localStorage.setItem(storageKey, JSON.stringify(updated));
    saved = updated;
    updateSaveButton();
    saveStatus.textContent = wasSaved ? 'Направление удалено.' : 'Направление сохранено.';
  } catch {
    saveStatus.textContent = 'Сохранение недоступно в этом браузере.';
  }
});

document.querySelector('#featured').replaceChildren(
  ...countries.map(countryButton),
);
document.querySelector('#country-steps').replaceChildren(...checklist.map(step => {
  const item = document.createElement('li');
  item.textContent = step;
  return item;
}));
search.addEventListener('input', renderCatalog);
document.querySelector('#back').addEventListener('click', showCatalog);
document.querySelectorAll('[data-open="catalog"]').forEach(button => button.addEventListener('click', showCatalog));
document.querySelectorAll('[data-open="account"]').forEach(button => button.addEventListener('click', () => {
  if (navigation.contains(button)) {
    const trigger = button.closest('.nav-dropdown').querySelector('.nav-trigger');
    const mobileMenuOpen = navigation.classList.contains('open');
    closeNavigation();
    (mobileMenuOpen ? menu : trigger).focus();
  }
  renderAccount();
  openDialog(account);
}));

const menu = document.querySelector('.menu');
const navigation = document.querySelector('#navigation');
const dropdowns = [...navigation.querySelectorAll('.nav-dropdown')];
const hoverMenus = window.matchMedia('(hover: hover)');
let pinnedDropdown = null;

function setDropdown(active) {
  if (pinnedDropdown !== active) pinnedDropdown = null;
  for (const dropdown of dropdowns) {
    const open = dropdown === active;
    dropdown.querySelector('.nav-trigger').setAttribute('aria-expanded', open);
    dropdown.querySelector('.nav-panel').hidden = !open;
  }
}

function closeNavigation() {
  setDropdown(null);
  navigation.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
}

menu.addEventListener('click', () => {
  if (navigation.classList.contains('open')) {
    closeNavigation();
  } else {
    navigation.classList.add('open');
    menu.setAttribute('aria-expanded', 'true');
  }
});
for (const dropdown of dropdowns) {
  const trigger = dropdown.querySelector('.nav-trigger');
  trigger.addEventListener('click', () => {
    if (pinnedDropdown === dropdown) {
      setDropdown(null);
    } else {
      setDropdown(dropdown);
      pinnedDropdown = dropdown;
    }
  });
  dropdown.addEventListener('pointerenter', event => {
    if (hoverMenus.matches && event.pointerType === 'mouse') setDropdown(dropdown);
  });
  dropdown.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && pinnedDropdown !== dropdown && trigger.matches('[aria-expanded="true"]') &&
        !dropdown.querySelector('.nav-panel').contains(document.activeElement)) {
      setDropdown(null);
    }
  });
  dropdown.addEventListener('focusout', event => {
    if (trigger.matches('[aria-expanded="true"]') && !dropdown.contains(event.relatedTarget) && !dropdown.matches(':hover')) {
      setDropdown(null);
    }
  });
}

navigation.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const active = navigation.querySelector('.nav-trigger[aria-expanded="true"]');
  if (active) {
    setDropdown(null);
    active.focus();
  } else if (navigation.classList.contains('open')) {
    closeNavigation();
    menu.focus();
  }
});
document.addEventListener('pointerdown', event => {
  if (!navigation.contains(event.target) && !menu.contains(event.target)) closeNavigation();
});
navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  const destination = document.querySelector(link.hash);
  if (destination instanceof HTMLDetailsElement) destination.open = true;
  closeNavigation();
}));

const finder = document.querySelector('#finder');
const finderSection = document.querySelector('#universities');
const queryInput = finder.elements.query;
const universityDialog = document.querySelector('#university');
const universityOverview = document.querySelector('#university-overview');
const programDetail = document.querySelector('#program-detail');
const programTitle = document.querySelector('#program-title');
let activeProgramButton;
const universityResults = document.querySelector('#university-results');
const universityStatus = document.querySelector('#university-status');

for (const country of countries) finder.elements.country.add(new Option(country.name, country.id));
for (const [id, field] of Object.entries(fields)) finder.elements.field.add(new Option(field.name, id));
for (const [id, label] of Object.entries(levels)) finder.elements.level.add(new Option(label, id));
const supportedLanguages = new Set(universities.flatMap(university => university.programs.map(program => program[3])));
for (const id of supportedLanguages) finder.elements.language.add(new Option(languages[id], id));

const ignoredWords = new Set('а в во для за и или из ищу как где мне на о об по с со хочу изучать учеба учебу учиться обучение поступить университет вуз программа программы направление найти подбери подберите лучший'.split(' '));

function words(value) {
  return value.toLocaleLowerCase('ru').replaceAll('ё', 'е').match(/[\p{L}\p{N}]+/gu) ?? [];
}

function tokenScore(term, values) {
  if (values.includes(term)) return 3;
  if (term.length >= 3 && values.some(value => value.startsWith(term))) return 2;
  if (term.length >= 5 && values.some(value => value.length >= 5 && value.startsWith(term.slice(0, -2)))) return 1;
  return 0;
}

function rankUniversity(university, criteria, terms) {
  if (criteria.country && criteria.country !== university.country) return null;
  const country = countries.find(item => item.id === university.country);
  const identity = words([university.name, university.aliases, university.city, country.name, country.aliases].join(' '));
  const matches = [];
  for (const program of university.programs) {
    const [name, field, level, language] = program;
    if (criteria.field && criteria.field !== field) continue;
    if (criteria.level && criteria.level !== level) continue;
    if (criteria.language && criteria.language !== language) continue;
    const title = words(name);
    const taxonomy = words([fields[field].name, fields[field].aliases, levels[level], languages[language], languageTerms[language]].join(' '));
    const scores = terms.map(term => {
      const weights = [tokenScore(term, title), tokenScore(term, identity), tokenScore(term, taxonomy)];
      return Math.max(weights[0] * 4, weights[1] * 3, weights[2] * 2);
    });
    if (scores.every(score => score > 0)) matches.push({ program, score: scores.reduce((sum, score) => sum + score, 0) });
  }
  if (!matches.length) return null;
  matches.sort((first, second) => second.score - first.score);
  return { university, country, matches, score: matches[0].score };
}

function element(tag, value, className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}

function setUniversityPhoto(image, university) {
  const photo = universityPhotos[university.id];
  image.style.objectPosition = photo?.position ?? '';
  const country = countries.find(item => item.id === university.country);
  image.hidden = !photo && !country?.photo;
  if (photo) {
    image.src = 'image/universities/' + university.id + '.webp';
    image.alt = photo.alt;
  } else if (country?.photo) {
    image.src = 'image/' + country.id + '.webp';
    image.alt = 'Иллюстрация направления: ' + country.name + '. Не фотография вуза.';
  } else {
    image.removeAttribute('src');
    image.alt = '';
  }
  return !photo && Boolean(country?.photo);
}

function renderUniversityPhotoCredits() {
  const credits = document.querySelector('#university-photo-credits');
  const photographed = universities.filter(university => universityPhotos[university.id]);
  credits.replaceChildren(...photographed.map(university => {
    const photo = universityPhotos[university.id];
    const item = element('li', university.name + ' · ');
    const source = element('a', photo.author);
    source.href = photo.source;
    item.append(source);
    if (photo.license) {
      const license = element('a', photo.license.name);
      license.href = photo.license.url;
      item.append(' · ', license);
    }
    return item;
  }));
}

function renderCountryPhotoCredits() {
  const credits = document.querySelector('#country-photo-credits');
  credits.replaceChildren(...countries.map(country => {
    const photo = countryPhotos[country.id];
    const item = element('li', country.name + ' · ' + photo.author + ' — ');
    const source = element('a', photo.title);
    source.href = photo.source;
    const license = element('a', photo.license.name);
    license.href = photo.license.url;
    item.append(source, ' · ', license);
    return item;
  }));
}

renderCountryPhotoCredits();
renderUniversityPhotoCredits();

// A small original line engraving for each field of study. All decoration is local.
const fieldEngravings = {
  it: 'M11 16 4 23l7 7m23-14 7 7-7 7M26 9l-7 28',
  engineering: 'M3 32h40M4 28l10-17 10 17 10-17 8 17M14 11v17m20-17v17M3 28h40',
  business: 'M4 37h38M8 32v-8h6v8m5 0V19h6v13m5 0V11h6v21M7 16l11-6 7 3 12-8',
  society: 'M4 13q10-4 18 2v22q-9-6-18-3zm36 0q-10-4-18 2v22q9-6 18-3zM8 19q5-1 10 2m9 0q5-3 9-2',
  science: 'M8 35 17 16l11 9 10-14M10 36a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm10-22a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm11 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm10-17a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  design: 'M5 36 23 5l18 31zM13 31l10-17 10 17zM7 36h34',
  arts: 'M15 31V13l20-5v20M15 18l20-5M15 31c0 6-10 9-10 3 0-5 10-8 10-3zm20-3c0 6-10 9-10 3 0-5 10-8 10-3z',
  medicine: 'M4 24h9l5-12 8 23 6-15 3 4h7',
};
function fieldEngraving(field) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 46 44');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'field-engraving');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', fieldEngravings[field] ?? fieldEngravings.society);
  svg.append(path);
  return svg;
}

function universityCard(result, isBest) {
  const { university, country, matches } = result;
  const card = element('article', '', 'university-card campus-postcard');
  card.dataset.country = country.id;
  const cover = element('div', '', 'postcard-cover');
  const photo = element('img', '', 'university-card-photo');
  photo.loading = 'lazy';
  photo.decoding = 'async';
  const hasCountryIllustration = setUniversityPhoto(photo, university);
  cover.append(photo);
  if (hasCountryIllustration) cover.append(element('span', 'Иллюстрация страны', 'postcard-caption'));
  card.append(cover);
  const copy = element('div', '', 'postcard-copy');
  const line = element('div', '', 'campus-dateline');
  line.append(element('span', country.name + ' · ' + university.city));
  copy.append(line, element('h3', university.name));
  if (isBest) copy.append(element('p', 'Лучшее совпадение в каталоге', 'postcard-match'));
  const scope = matches.length < university.programs.length;
  const summary = scope ? matches[0].program[0] : [...new Set(matches.map(({program}) => fields[program[1]].name))].slice(0, 3).join(' · ');
  copy.append(element('p', summary, 'postcard-summary'));
  const footer = element('div', '', 'postcard-foot');
  footer.append(element('span', 'Программ: ' + university.programs.length));
  const button = element('button', 'Открыть вуз', 'postcard-open');
  button.type = 'button';
  button.setAttribute('aria-label', 'Открыть вуз: ' + university.name);
  button.addEventListener('click', () => showUniversity(result));
  footer.append(button);
  copy.append(footer);
  card.append(copy);
  return card;
}

function renderUniversities() {
  const criteria = Object.fromEntries(new FormData(finder));
  const query = criteria.query.replace(/(?:^|\s)на\s+(русском|английском|китайском|казахском|сербском)(?=\s|$|[,!?])/giu, (phrase, language) => {
    const requestedLanguage = Object.keys(languageTerms).find(id => words(languageTerms[id]).includes(language.toLowerCase()));
    criteria.language = criteria.language && criteria.language !== requestedLanguage ? 'conflict' : requestedLanguage;
    return ' ';
  });
  const terms = [...new Set(words(query).filter(word => !ignoredWords.has(word)))];
  const results = universities.map(university => rankUniversity(university, criteria, terms)).filter(Boolean);
  results.sort((first, second) => second.score - first.score);
  const best = results[0]?.score > (results[1]?.score ?? 0);
  universityResults.replaceChildren(...results.map((result, index) => universityCard(result, best && index === 0)));
  universityStatus.textContent = results.length
    ? 'Найдено вузов: ' + results.length
    : 'В каталоге нет совпадений. Попробуй изменить запрос или сбросить фильтры.';
}

function showUniversity({ university, country, matches }) {
  universityOverview.hidden = false;
  programDetail.hidden = true;
  universityDialog.setAttribute('aria-labelledby', 'university-title');
  activeProgramButton = null;
  document.querySelector('#university-title').textContent = university.name;
  document.querySelector('#university-location').textContent = country.name + ' · ' + university.city;
  const image = document.querySelector('#university-photo');
  const hasCountryIllustration = setUniversityPhoto(image, university);
  universityDialog.dataset.country = country.id;
  const caption = document.querySelector('#university-photo-caption');
  caption.textContent = hasCountryIllustration ? 'Иллюстрация страны' : image.alt;
  caption.hidden = !caption.textContent;
  const matched = new Set(matches.map(item => item.program));
  const programs = [...university.programs].sort((first, second) => Number(matched.has(second)) - Number(matched.has(first)));
  const fieldSelect = document.querySelector('#campus-field');
  const fieldIds = [...new Set(programs.map(program => program[1]))];
  fieldSelect.replaceChildren(new Option('Все области', ''), ...fieldIds.map(id => new Option(fields[id].name, id)));
  fieldSelect.parentElement.hidden = fieldIds.length < 2;
  const tiles = document.querySelector('#university-programs');
  const heading = document.querySelector('#university-program-heading');
  function renderProgramTiles() {
    const visible = fieldSelect.value ? programs.filter(program => program[1] === fieldSelect.value) : programs;
    heading.textContent = 'Программы подготовки (' + visible.length + ')';
    tiles.replaceChildren(...visible.map(program => {
      const [name, field, level, language] = program;
      const item = element('li', '', 'course-tile');
      const button = element('button', '', 'program-button');
      button.type = 'button';
      button.dataset.field = field;
      const top = element('span', '', 'course-top');
      top.append(fieldEngraving(field), element('span', fields[field].name));
      button.append(top, element('strong', name, 'course-name'), element('small', levels[level] + ' · ' + languages[language], 'course-facts'));
      if (matches.length < programs.length && matched.has(program)) {
        button.append(element('span', 'По твоему запросу', 'course-match'));
      }
      button.addEventListener('click', () => showProgram(university, country, program, button));
      item.append(button);
      return item;
    }));
  }
  fieldSelect.onchange = renderProgramTiles;
  renderProgramTiles();
  document.querySelector('#university-documents').replaceChildren(...[...baseDocuments, ...university.documents].map(item => element('li', item)));
  document.querySelector('#university-career').textContent = university.career;
  document.querySelector('#university-program-link').href = university.programsUrl;
  document.querySelector('#university-admission').href = university.admission;
  document.querySelector('#university-site').href = university.site;
  openDialog(universityDialog);
  universityDialog.scrollTop = 0;
}

function showProgram(university, country, [name, field, level, language], button) {
  activeProgramButton = button;
  programDetail.dataset.field = field;
  document.querySelector('#program-field').textContent = fields[field].name;
  document.querySelector('.course-emblem').replaceChildren(fieldEngraving(field));
  const profile = profileByProgram.get(name);
  const official = officialProgramFacts.get([university.id, name, level].join(':'));
  programTitle.textContent = name;
  document.querySelector('#program-university').textContent = university.name + ' · ' + university.city;
  document.querySelector('#program-level').textContent = levels[level];
  document.querySelector('#program-language').textContent = languages[language];
  document.querySelector('#program-duration').textContent = official?.duration ??
    indicativeDurations[country.id]?.[level] ?? 'Уточни у приёмной комиссии';
  document.querySelector('#program-overview').textContent = (official?.overview ?? profile.overview) + '.';
  document.querySelector('#program-subject-heading').textContent = official?.subjects ? 'Что изучают по данным вуза' : 'Какие предметы обычно изучают';
  document.querySelector('#program-subjects').replaceChildren(
    ...(official?.subjects ?? profile.subjects).map(subject => element('li', subject)),
  );
  document.querySelector('#program-career').textContent = official?.careers ?? profile.careers;
  document.querySelector('#program-source-note').textContent = official?.subjects && official.duration
    ? 'Указаны отдельные темы из описания вуза. Полный учебный план и условия набора смотри в официальных материалах.'
    : 'Предметы и сроки без подтверждения вуза указаны как ориентир. Язык, длительность и полный учебный план уточняй для своего года набора.';
  const source = document.querySelector('#program-source');
  source.href = official?.source ?? university.programsUrl;
  source.textContent = official?.source ? 'Официальная страница программы ↗' : 'Каталог программ вуза ↗';
  document.querySelector('#program-admission').href = university.admission;
  universityOverview.hidden = true;
  programDetail.hidden = false;
  universityDialog.setAttribute('aria-labelledby', 'program-title');
  programTitle.focus({preventScroll: true});
  universityDialog.scrollTop = 0;
}

function backToPrograms() {
  programDetail.hidden = true;
  universityOverview.hidden = false;
  universityDialog.setAttribute('aria-labelledby', 'university-title');
  activeProgramButton.focus();
}

document.querySelector('#back-to-programs').addEventListener('click', backToPrograms);
universityDialog.addEventListener('cancel', event => {
  if (programDetail.hidden) return;
  event.preventDefault();
  backToPrograms();
});

function clearUniversityResults(message = '') {
  universityResults.replaceChildren();
  universityStatus.textContent = message;
}

function showFinder(countryId) {
  if (countryId) {
    finder.reset();
    finder.elements.country.value = countryId;
    clearUniversityResults();
  }
  if (location.protocol !== 'file:') history.replaceState(null, '', '#universities');
  (countryId ? finder.elements.country : queryInput).focus({preventScroll: true});
  finderSection.scrollIntoView({ block: 'start' });
}

finder.addEventListener('submit', event => {
  event.preventDefault();
  renderUniversities();
  const statusBounds = universityStatus.getBoundingClientRect();
  if (statusBounds.top < 0 || statusBounds.bottom > window.innerHeight) {
    universityStatus.scrollIntoView({ block: 'start' });
  }
});
finder.addEventListener('input', () => {
  if (universityStatus.textContent) clearUniversityResults('Нажми «Найти вузы», чтобы применить фильтры.');
});
finder.addEventListener('reset', () => clearUniversityResults());
document.querySelectorAll('[data-find]').forEach(button => button.addEventListener('click', () => showFinder()));
document.querySelector('#show-country-universities').addEventListener('click', () => {
  countryDialog.close();
  showFinder(selectedCountry.id);
  renderUniversities();
});

// The photographed campus on the front page opens its real catalog record.
const featuredCampus = universities.find(university => university.id === 'pku');
if (featuredCampus) {
  setUniversityPhoto(document.querySelector('#featured-campus-photo'), featuredCampus);
  document.querySelector('#featured-campus').addEventListener('click', () => {
    showUniversity(rankUniversity(featuredCampus, {}, []));
  });
}
