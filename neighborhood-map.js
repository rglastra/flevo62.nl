const mapElement = document.querySelector('#neighborhood-map');
const fallbackMap = document.querySelector('.neighborhood-map-fallback');
const mapStatus = document.querySelector('.neighborhood-map-status');
const places = [...document.querySelectorAll('.neighborhood-places li')];

function initializeNeighborhoodMap() {
  if (window.location.protocol === 'file:') {
    mapStatus.hidden = false;
    mapStatus.textContent = 'De kaart met voorzieningen is beschikbaar wanneer de site via een webserver wordt bekeken.';
    return;
  }

  if (!window.L || !document.querySelector('#leaflet-css').sheet) {
    mapStatus.hidden = false;
    mapStatus.textContent = 'De voorzieningen kunnen niet op de kaart worden weergegeven. Bekijk de grotere kaart in OpenStreetMap.';
    return;
  }

  mapElement.hidden = false;
  fallbackMap.hidden = true;
  mapStatus.hidden = false;
  mapStatus.textContent = 'Selecteer een pictogram om te zien wat daar is.';

  const map = L.map(mapElement, {
    scrollWheelZoom: false,
    dragging: !L.Browser.mobile
  });
  const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-bijdragers'
  });
  tiles.on('tileerror', () => {
    mapStatus.textContent = 'De kaart kon niet volledig worden geladen. Bekijk de grotere kaart in OpenStreetMap.';
  });
  tiles.addTo(map);

  const bounds = [];
  places.forEach(place => {
    const coordinates = [Number(place.dataset.lat), Number(place.dataset.lon)];
    const name = place.textContent.trim();
    const icon = L.divIcon({
      className: `neighborhood-marker${place.dataset.offset ? ` neighborhood-marker--${place.dataset.offset}` : ''}`,
      html: `<span aria-hidden="true">${place.dataset.icon}</span>`,
      iconSize: [44, 44],
      iconAnchor: [22, 22]
    });
    const popup = document.createElement('span');
    popup.textContent = name;
    const marker = L.marker(coordinates, { icon, title: name }).bindPopup(popup);
    marker.on('add', () => marker.getElement().setAttribute('aria-label', name));
    marker.addTo(map);
    bounds.push(coordinates);
  });

  map.fitBounds(bounds, { padding: [30, 30], maxZoom: 16 });
  const updateMarkerSpacing = () => {
    mapElement.classList.toggle('neighborhood-map-canvas--spread', map.getZoom() < 17);
  };
  map.on('zoomend', updateMarkerSpacing);
  updateMarkerSpacing();
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      observer.disconnect();
      initializeNeighborhoodMap();
    }
  });
  observer.observe(fallbackMap);
} else {
  initializeNeighborhoodMap();
}
