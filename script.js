/* ==========================================================
   Memory map: script
   Three screens: start -> state (pick a region) -> city (places and cards).
   Flow: data -> state variables -> draw the screen -> click -> change state -> redraw
   Each place's icon is a transparent PNG in assets/icons (made by tools/make_icons.py).
   ========================================================== */

"use strict";

// ----------------------------------------------------------
// 1. Data: the content lives here, not in the HTML.
//    x, y: center of each landmark on the 1400 x 900 city map (from labels-and-positions.md).
//    r: rough radius of the landmark on that map, in the same units (sets the drawing's size).
//    shape: the icon's name (assets/icons/<shape>.png).
//    art: the card drawing (in assets/illustrations/small).
// ----------------------------------------------------------
const MAP_SIZE = { width: 1400, height: 900 };


// The background versions have the streets, water and paper, but no landmark drawings.
// The icons take the place of those drawings, so the two do not show twice.
const CITIES = {
  "Ann Arbor": { src: "assets/maps/ann-arbor-background.png", alt: "Map of Ann Arbor" },
  "Detroit": { src: "assets/maps/detroit-background.png", alt: "Map of Detroit" },
  "Dexter": { src: "assets/maps/dexter-background.png", alt: "Map of Dexter" },
};

// Text printed on each map (the Figma labels), as HTML. x, y: the label's anchor on the 1400 x 900 map.
// size: the Figma font size in map units. tone: "navy" (places) or "sepia" (streets, rivers, titles).
// kind: "title" for the big city name in the corner. italic: for streets and rivers.
const MAP_LABELS = {
  "Ann Arbor": [
    { text: "ANN ARBOR", x: 52, y: 86, size: 48, tone: "sepia", kind: "title" },
    { text: "Michigan Stadium", x: 566, y: 588, size: 19, tone: "navy" },
    { text: "RoosRoast coffee", x: 704, y: 656, size: 19, tone: "navy" },
    { text: "Argo Park run", x: 463, y: 308, size: 19, tone: "navy" },
    { text: "downtown Ann Arbor", x: 593, y: 410, size: 18, tone: "sepia", italic: true },
    { text: "Huron River", x: 300, y: 216, size: 16, tone: "sepia", italic: true },
  ],
  "Detroit": [
    { text: "DETROIT", x: 52, y: 86, size: 48, tone: "sepia", kind: "title" },
    { text: "Fisher Theatre", x: 953, y: 311, size: 19, tone: "navy" },
    { text: "Detroit Institute of Arts", x: 1009, y: 444, size: 19, tone: "navy" },
    { text: "Detroit Jazz Festival", x: 1104, y: 643, size: 19, tone: "navy" },
    { text: "downtown Detroit", x: 1093, y: 481, size: 18, tone: "sepia", italic: true },
    { text: "Detroit River", x: 1029, y: 683, size: 16, tone: "sepia", italic: true },
  ],
  "Dexter": [
    { text: "DEXTER", x: 52, y: 86, size: 48, tone: "sepia", kind: "title" },
    { text: "Nixon Farms", x: 817, y: 547, size: 19, tone: "navy" },
    { text: "village of Dexter", x: 655, y: 633, size: 18, tone: "sepia", italic: true },
    { text: "Huron River", x: 531, y: 292, size: 16, tone: "sepia", italic: true },
  ],
};

const PLACES = [
  {
    id: "argo", city: "Ann Arbor", title: "Argo Park Run", x: 551, y: 344, r: 95, shape: "runner", art: "runner.png",
    text: "I don't have a car in Michigan, so I run for most of my errands, even to the grocery store. There's always water along the way, and every run puts me in a better mood.",
  },
  {
    id: "stadium", city: "Ann Arbor", title: "Michigan Stadium", x: 566, y: 526, r: 95, shape: "stadium", art: "stadium.png",
    marks: [
      { text: "M", x: 566, y: 518, tone: "navy" },
      { text: "M", x: 617, y: 520, tone: "gold" },
    ],
    text: "My first football game, and my first tailgate. We don't have this kind of culture in Korea, so everything felt new. It made me feel a little more like a University of Michigan student, and I liked that sense of belonging.",
  },
  {
    id: "roos", city: "Ann Arbor", title: "RoosRoast Coffee", x: 660, y: 584, r: 55, shape: "cup", art: "cup.png",
    text: "My favorite cafe in Ann Arbor. It's about 5 km from home, so a 10 km round-trip run for coffee beans is totally worth it. I buy their beans and make lattes at home, and they're so good. Fully recommend.",
  },
  {
    id: "fisher", city: "Detroit", title: "Fisher Theatre", x: 953, y: 265, r: 90, shape: "fisher", art: "fisher_APPROVED.png",
    text: "A musical that's really famous back home in Korea, and it won a Tony. In New York it was always too expensive or sold out, but in Detroit a student rush ticket was $30, almost the front row. When it ended I was crying.",
  },
  {
    id: "dia", city: "Detroit", title: "Detroit Institute of Arts", x: 1009, y: 392, r: 95, shape: "museum", art: "museum.png",
    text: "I came during the day before the jazz festival because everyone said it was huge, and it was. The Detroit Industry murals by Diego Rivera stayed with me, and the free guided explanations made it even better.",
  },
  {
    id: "jazz", city: "Detroit", title: "Detroit Jazz Festival", x: 1104, y: 591, r: 115, shape: "jazz", art: "jazz.png",
    text: "I already loved jazz, but this festival is special. It's one of the biggest free jazz festivals in the US. I'm going back every single year, and across the river is Canada, one bridge away. As a Korean, that still amazes me.",
  },
  {
    id: "farm", city: "Dexter", title: "Nixon Farms", x: 817, y: 439, r: 105, shape: "farm", art: "farm_scene_v2.png",
    text: "Pumpkin culture is something new for me in Michigan, and I noticed how much people here love fall. It was my first time in a corn maze, and my first apple cider at a farm. I got to see the animals too. Such a good outing.",
  },
];


const state = {
  screen: "start",       
  city: "Ann Arbor",  
  selectedId: "stadium",
};

const screens = {
  start: document.querySelector("#screen-start"),
  state: document.querySelector("#screen-state"),
  city: document.querySelector("#screen-city"),
};
const startButton = document.querySelector("#start-button");
const backToState = document.querySelector("#back-to-state");
const cityTitle = document.querySelector("#city-title");
const cityTabs = document.querySelector("#city-tabs");
const map = document.querySelector("#map");
const mapImage = document.querySelector("#map-image");
const cardCity = document.querySelector("#card-city");
const cardTitle = document.querySelector("#card-title");
const cardText = document.querySelector("#card-text");
const cardArt = document.querySelector("#card-art");
const visitButton = document.querySelector("#visit-button");
const visitCount = document.querySelector("#visit-count");

const STAMP_API_URL = "https://script.google.com/macros/s/AKfycbxHIJRyDEcS5c7I5ruZ3QpSUeA4zFELw4bLLOB8FKDp-JGwtdvp7U7bEVAh9s-9-opJXQ/exec";
const VISITED_KEY = "memory-map-visited";
let visitCounts = {}; 

function loadVisited() {
  try {
    return JSON.parse(localStorage.getItem(VISITED_KEY)) || [];
  } catch (error) {
    return [];
  }
}

function saveVisited(list) {
  try {
    localStorage.setItem(VISITED_KEY, JSON.stringify(list));
  } catch (error) {
  }
}

function fetchCounts() {
  if (!STAMP_API_URL) return Promise.resolve();

  return new Promise((resolve) => {
    const callbackName = "memoryMapCounts";

    function cleanup() {
      delete window[callbackName];
      script.remove();
    }

    window[callbackName] = (data) => {
      visitCounts = data || {};
      renderCard();
      cleanup();
      resolve();
    };

    const script = document.createElement("script");
    script.src = STAMP_API_URL + "?callback=" + callbackName;
    script.onerror = () => {
      cleanup();
      resolve();
    };
    document.head.appendChild(script);
  });
}

async function markVisited(id) {
  const list = loadVisited();
  if (list.includes(id)) return;
  list.push(id);
  saveVisited(list);

  visitCounts[id] = (visitCounts[id] || 0) + 1;
  renderCard();

  if (STAMP_API_URL) {
    try {
      await fetch(STAMP_API_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify({ id: id }),
      });
      fetchCounts(); 
    } catch (error) {
    }
  }
}

function renderVisit(place) {
  const done = loadVisited().includes(place.id);
  visitButton.textContent = done ? "Thanks, we've both been here!" : "Hey, I also visited here!";
  visitButton.classList.toggle("is-visited", done);
  visitButton.setAttribute("aria-disabled", String(done));
  const count = visitCounts[place.id] || 0;
  visitCount.textContent = count === 1 ? "1 person has been here" : count + " people have been here";
}

function toPercent(value, total) {
  return (value / total) * 100 + "%";
}

function placesIn(city) {
  return PLACES.filter((place) => place.city === city);
}

function findPlace(id) {
  return PLACES.find((place) => place.id === id);
}


let renderedCity = null;

function renderMap() {
  if (renderedCity === state.city) return;
  renderedCity = state.city;

  const city = CITIES[state.city];
  mapImage.src = city.src;
  mapImage.alt = city.alt;

  map.querySelectorAll(".place, .map-mark, .map-label").forEach((el) => el.remove());



  (MAP_LABELS[state.city] || []).forEach((label) => {
    const span = document.createElement("span");
    span.className = "map-label map-label--" + label.tone +
      (label.kind === "title" ? " map-label--title" : "") +
      (label.italic ? " map-label--italic" : "");
    span.textContent = label.text;
    span.setAttribute("aria-hidden", "true");
    span.style.left = toPercent(label.x, MAP_SIZE.width);
    span.style.top = toPercent(label.y, MAP_SIZE.height);
    span.style.setProperty("--u", String(label.size / 14));
    map.appendChild(span);
  });
  
  document.querySelector(".skip-link").addEventListener("click", (event) => {
    event.preventDefault();
    openCity("Ann Arbor");
  });

  placesIn(state.city).forEach((place) => {
    (place.marks || []).forEach((mark) => {
      const label = document.createElement("span");
      label.className = "map-mark map-mark--" + mark.tone;
      label.textContent = mark.text;
      label.setAttribute("aria-hidden", "true");
      label.style.left = toPercent(mark.x, MAP_SIZE.width);
      label.style.top = toPercent(mark.y, MAP_SIZE.height);
      map.appendChild(label);
    });

    const icon_ = ICONS[place.shape];
    const button = document.createElement("button");
    button.type = "button";
    button.className = "place";
    button.dataset.id = place.id;
    button.setAttribute("aria-label", place.title + ", " + place.city);

    button.style.left = toPercent(icon_.cx, MAP_SIZE.width);
    button.style.top = toPercent(icon_.cy, MAP_SIZE.height);
    button.style.width = toPercent(icon_.w, MAP_SIZE.width);
    button.style.height = toPercent(icon_.h, MAP_SIZE.height);


    const icon = document.createElement("img");
    icon.className = "place-icon";
    icon.src = "assets/icons/" + place.shape + ".png";
    icon.alt = "";
    button.appendChild(icon);

    map.appendChild(button);
  });
}

function renderCityHeader() {
  cityTitle.textContent = state.city;
  cityTabs.querySelectorAll("button[data-city]").forEach((tab) => {
    tab.setAttribute("aria-pressed", String(tab.dataset.city === state.city));
  });
}

function renderCard() {
  const place = findPlace(state.selectedId);
  cardCity.textContent = place.city;
  cardTitle.textContent = place.title;
  cardText.textContent = place.text;

  renderVisit(place);

  if (place.art) {
    cardArt.src = "assets/illustrations/small/" + place.art;
    cardArt.hidden = false;
    cardArt.parentElement.classList.add("has-art");
  } else {
    cardArt.hidden = true;
    cardArt.parentElement.classList.remove("has-art");
  }
}

function renderSelection() {
  map.querySelectorAll(".place").forEach((place) => {
    place.setAttribute("aria-pressed", String(place.dataset.id === state.selectedId));
  });
}

// Shows only the screen for state.screen.
// When the screen changes, the new one fades in (CSS animation). Reduced-motion users get no animation (styles.css).
let shownScreen = null;
function renderScreens() {
  Object.keys(screens).forEach((name) => {
    screens[name].hidden = name !== state.screen;
  });

  if (shownScreen === state.screen) return; // same screen: no animation
  shownScreen = state.screen;

  const next = screens[state.screen];
  next.classList.remove("is-entering");
  void next.offsetWidth; // reading a layout value restarts the CSS animation
  next.classList.add("is-entering");
}

// Draws everything from the current state. Call this after every change.
function render() {
  renderScreens();
  renderMap();
  renderCityHeader();
  renderCard();
  renderSelection();
}

// ----------------------------------------------------------
// 6. Actions: the only places where state changes.
// ----------------------------------------------------------

// Moves to a screen and puts focus on its heading, so keyboard and screen reader users land in the right place.
function goTo(screenName, focusTarget) {
  state.screen = screenName;
  render();
  if (focusTarget) focusTarget.focus();
}

// Opens one city's map and selects its first place.
function openCity(city) {
  state.city = city;
  state.selectedId = placesIn(city)[0].id;
  goTo("city", cityTitle);
}

// Switches city from the tabs on the city screen.
function switchCity(city) {
  state.city = city;
  state.selectedId = placesIn(city)[0].id;
  render();
}

// Selects a place. If it is in another city, switch to that city first.
function selectPlace(id) {
  const place = findPlace(id);
  state.city = place.city;
  state.selectedId = id;
  render();
}

// ----------------------------------------------------------
// 7. Events: connect user actions to the actions above.
// ----------------------------------------------------------

// Screen 1: the start button opens the state picture.
startButton.addEventListener("click", () => {
  goTo("state", document.querySelector("#state-title"));
});

// Screen 2: each region opens its city. Back goes to the start screen.
screens.state.addEventListener("click", (event) => {
  const region = event.target.closest("button[data-city]");
  if (region) {
    openCity(region.dataset.city);
    return;
  }
  if (event.target.closest("button[data-go='start']")) {
    goTo("start", document.querySelector("#start-title"));
  }
});

// Screen 3: back to the state picture, focusing the region we came from.
function backFromCity() {
  goTo("state", document.querySelector('.region[data-city="' + state.city + '"]'));
}

backToState.addEventListener("click", backFromCity);

// Esc goes back one screen: city -> state -> start. The same as the Back buttons.
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (state.screen === "city") {
    backFromCity();
  } else if (state.screen === "state") {
    goTo("start", document.querySelector("#start-title"));
  }
});

// Screen 3: the city tabs switch the map without leaving the screen.
cityTabs.addEventListener("click", (event) => {
  const tab = event.target.closest("button[data-city]");
  if (!tab) return;
  switchCity(tab.dataset.city);
});

// Screen 3: "I've been here" marks the selected place as visited.
visitButton.addEventListener("click", () => {
  markVisited(state.selectedId);
});

// Screen 3: places are created later, so listen on the map and check which one was clicked.
map.addEventListener("click", (event) => {
  const place = event.target.closest(".place");
  if (!place) return;
  selectPlace(place.dataset.id);
});

// ----------------------------------------------------------
// 8. Start: draw the first screen.
// ----------------------------------------------------------
render();
fetchCounts();

// TODO (next steps):
// - Labels for each landmark (as HTML text, shown on hover)
// - Keyboard arrow keys between places
