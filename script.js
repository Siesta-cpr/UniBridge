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

function countryButton(country, photo = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = country.name;
  if (photo) {
    button.className = 'country-card';
    button.dataset.country = country.id;
    const caption = document.createElement('span');
    const count = document.createElement('small');
    caption.textContent = country.name;
    count.textContent = universities.filter(university => university.country === country.id).length + ' вузов';
    caption.append(count);
    button.replaceChildren(caption);
  }
  if (photo && country.photo) {
    const image = document.createElement('img');
    image.src = 'image/' + country.id + '.webp';
    image.alt = '';
    button.prepend(image);
  }
  button.addEventListener('click', () => showCountry(country));
  return button;
}

function renderCatalog() {
  const query = search.value.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е');
  const matches = countries.filter(country => country.name.toLocaleLowerCase('ru').includes(query));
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
  document.querySelector('#country-title').textContent = country.name;
  const photo = document.querySelector('#country-photo');
  photo.hidden = !country.photo;
  if (country.photo) photo.src = 'image/' + country.id + '.webp';
  document.querySelector('#country-description').textContent = country.description;
  saveStatus.textContent = '';
  updateSaveButton();
  openDialog(countryDialog);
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
  ...countries.map(country => countryButton(country, true)),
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
  image.src = 'image/universities/' + university.id + '.webp';
  image.alt = photo.alt;
}

function renderUniversityPhotoCredits() {
  const credits = document.querySelector('#university-photo-credits');
  credits.replaceChildren(...universities.map(university => {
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

renderUniversityPhotoCredits();

function universityCard(result, isBest) {
  const { university, country, matches } = result;
  const card = element('article', '', 'university-card');
  const photo = element('img', '', 'university-card-photo');
  photo.loading = 'lazy';
  photo.decoding = 'async';
  setUniversityPhoto(photo, university);
  card.append(photo);
  if (isBest) card.append(element('p', 'Лучшее совпадение в каталоге', 'match-label'));
  card.append(element('p', country.name + ' · ' + university.city, 'location'));
  card.append(element('h3', university.name));
  const programs = matches.slice(0, 3).map(({program}) => element('li', program[0]));
  const list = element('ul', '', 'program-list');
  list.append(...programs);
  card.append(list);
  const shown = matches.length > 3 ? 'Ещё ' + (matches.length - 3) + ' в карточке · ' : '';
  card.append(element('p', shown + 'Всего программ: ' + university.programs.length, 'location'));
  const button = element('button', 'Программы и документы →', 'outline');
  button.type = 'button';
  button.addEventListener('click', () => showUniversity(result));
  card.append(button);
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
  setUniversityPhoto(document.querySelector('#university-photo'), university);
  document.querySelector('#university-program-heading').textContent = 'Программы подготовки (' + university.programs.length + ')';
  const matched = new Set(matches.map(item => item.program));
  const programs = [...university.programs].sort((first, second) => Number(matched.has(second)) - Number(matched.has(first)));
  document.querySelector('#university-programs').replaceChildren(...programs.map(program => {
    const [name, field, level, language] = program;
    const item = element('li', '');
    const button = element('button', '', 'program-button');
    button.type = 'button';
    button.append(element('span', name), element('small', fields[field].name + ' · ' + levels[level] + ' · ' + languages[language]));
    button.addEventListener('click', () => showProgram(university, country, program, button));
    item.append(button);
    if (matches.length < programs.length && matched.has(program)) {
      item.classList.add('matching-program');
    }
    return item;
  }));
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
});
