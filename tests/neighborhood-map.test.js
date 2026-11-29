const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

function setup({ library = true, css = true, protocol = 'https:' } = {}) {
  const classes = new Set();
  const mapElement = { hidden: true, classList: { toggle(name, enabled) { enabled ? classes.add(name) : classes.delete(name); } } };
  const fallback = { hidden: false };
  const status = { hidden: true, textContent: '' };
  const places = [
    { dataset: { lat: '53.1', lon: '6.07', icon: '🏡' }, textContent: 'Flevo 62' },
    { dataset: { lat: '53.09', lon: '6.08', icon: '🛒' }, textContent: 'Jumbo' }
  ];
  const markers = [];
  let tileError;
  let zoom = 15;
  const map = {
    fitBounds(bounds) { this.bounds = bounds; },
    getZoom: () => zoom,
    on(type, callback) { this[type] = callback; }
  };
  const L = {
    Browser: { mobile: false },
    map: () => map,
    divIcon: options => options,
    marker(coordinates, options) {
      const marker = {
        coordinates, options,
        bindPopup(popup) { this.popup = popup; return this; },
        on() { return this; },
        addTo() { return this; }
      };
      markers.push(marker);
      return marker;
    },
    tileLayer: () => ({
      on(type, callback) { if (type === 'tileerror') tileError = callback; },
      addTo() {}
    })
  };
  const elements = {
    '#neighborhood-map': mapElement,
    '.neighborhood-map-fallback': fallback,
    '.neighborhood-map-status': status,
    '#leaflet-css': { sheet: css ? {} : null }
  };
  const document = {
    querySelector: selector => elements[selector],
    querySelectorAll: () => places,
    createElement: () => ({})
  };
  runInNewContext(readFileSync('neighborhood-map.js', 'utf8'), {
    document, window: library ? { L, location: { protocol } } : { location: { protocol } }, L
  });
  return { mapElement, fallback, status, markers, map, tileError, classes, setZoom(value) { zoom = value; map.zoomend(); } };
}

test('places appear on the map with their own coordinates and names', () => {
  const { mapElement, fallback, markers, map } = setup();
  assert.equal(mapElement.hidden, false);
  assert.equal(fallback.hidden, true);
  assert.equal(markers.length, 2);
  assert.equal(markers[1].popup.textContent, 'Jumbo');
  assert.equal(markers[1].coordinates[0], 53.09);
  assert.equal(markers[1].coordinates[1], 6.08);
  assert.equal(map.bounds.length, 2);
});

test('missing map assets retain the existing map and explain the limitation', () => {
  for (const options of [{ library: false }, { css: false }]) {
    const { mapElement, fallback, status } = setup(options);
    assert.equal(mapElement.hidden, true);
    assert.equal(fallback.hidden, false);
    assert.equal(status.hidden, false);
    assert.match(status.textContent, /niet op de kaart/);
  }
});

test('a tile failure is reported with a route to the larger map', () => {
  const { status, tileError } = setup();
  tileError();
  assert.match(status.textContent, /niet volledig.*grotere kaart/);
});

test('a local file preview does not request map tiles without a web referrer', () => {
  const { mapElement, fallback, status } = setup({ protocol: 'file:' });
  assert.equal(mapElement.hidden, true);
  assert.equal(fallback.hidden, false);
  assert.match(status.textContent, /webserver/);
});

test('close markers use extra spacing only at the overview zoom', () => {
  const { classes, setZoom } = setup();
  assert.equal(classes.has('neighborhood-map-canvas--spread'), true);
  setZoom(17);
  assert.equal(classes.has('neighborhood-map-canvas--spread'), false);
  setZoom(15);
  assert.equal(classes.has('neighborhood-map-canvas--spread'), true);
});

test('the shopping centre has one marker and schools have separate markers', () => {
  const html = readFileSync('index.html', 'utf8');
  const names = [...html.matchAll(/<li data-lat="[^"]+" data-lon="[^"]+"[^>]*>([^<]+)<\/li>/g)].map(match => match[1]);
  assert.equal(names.filter(name => name === 'Winkelcentrum De Drait').length, 1);
  for (const name of ['PCBO De Voorde', 'OBS De Meander', 'Montessorischool De Plotter']) {
    assert.ok(names.includes(name), `${name} is missing`);
  }
  for (const name of ['Jumbo', 'Lidl', 'terStal', 'Eatcounter De Drait']) {
    assert.ok(!names.includes(name), `${name} should not have a separate marker`);
  }
});
