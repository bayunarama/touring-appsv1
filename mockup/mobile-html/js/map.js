/* ==========================================================================
   RideTogether — Mapbox integration
   Live group map + ride summary map, with the SVG map as automatic fallback.
   Requires a PUBLIC token (pk.…) from js/mapbox-config.js or ?token=…
   ========================================================================== */
(function () {
  'use strict';

  const PARAMS = new URLSearchParams(window.location.search);
  const FORCE_FALLBACK = PARAMS.get('map') === 'off';
  const TOKEN = (
    window.RIDETOGETHER_MAPBOX_TOKEN ||
    PARAMS.get('token') ||
    ''
  ).trim();

  const DARK_STYLE = 'mapbox://styles/mapbox/dark-v11';
  const SATELLITE_STYLE = 'mapbox://styles/mapbox/satellite-streets-v12';

  /* Route Bandung (Dago) → Lembang, simplified from a real driving geometry. */
  const ROUTE = [
    [107.61367, -6.884518], [107.613868, -6.884506], [107.6141, -6.883787],
    [107.615787, -6.881698], [107.6168, -6.878083], [107.61836, -6.875916],
    [107.619584, -6.873159], [107.619886, -6.87224], [107.620112, -6.870515],
    [107.620557, -6.869153], [107.620614, -6.867749], [107.621032, -6.866418],
    [107.620592, -6.865784], [107.620822, -6.865107], [107.620718, -6.863837],
    [107.620543, -6.863713], [107.619028, -6.863385], [107.618832, -6.862979],
    [107.618872, -6.862515], [107.618715, -6.862346], [107.616035, -6.860895],
    [107.618475, -6.856497], [107.618616, -6.855878], [107.617959, -6.853264],
    [107.617427, -6.850086], [107.616889, -6.849128], [107.618855, -6.84815],
    [107.619768, -6.847488], [107.621193, -6.845375], [107.621947, -6.843631],
    [107.622178, -6.84296], [107.622136, -6.842731], [107.621175, -6.840538],
    [107.621191, -6.839978], [107.620676, -6.839364], [107.619707, -6.838754],
    [107.619649, -6.837839], [107.620522, -6.836098], [107.62249, -6.834807],
    [107.622579, -6.834455], [107.622523, -6.83346], [107.622667, -6.833001],
    [107.623412, -6.831502], [107.624132, -6.829541], [107.625341, -6.827289],
    [107.625516, -6.826739], [107.625162, -6.825532], [107.625163, -6.824373],
    [107.624197, -6.824119], [107.624451, -6.822838], [107.622952, -6.822707],
    [107.622629, -6.822588], [107.621825, -6.820562], [107.621899, -6.819478],
    [107.622408, -6.817496], [107.61862, -6.815722], [107.618217, -6.815783],
    [107.617401, -6.81635], [107.61423, -6.814946], [107.616285, -6.81172],
    [107.616479, -6.811648], [107.616862, -6.811814]
  ];

  const DESTINATION = ROUTE[ROUTE.length - 1];

  /* Rider demo positions sit on the route, behind the self rider. */
  const RIDERS = {
    bagus: { coord: [107.624519, -6.82882], initial: 'B', label: 'Kamu', cls: 'marker--self', aria: 'Bagus, kamu, posisi aktif' },
    rizky: { coord: [107.621835, -6.835236], initial: 'R', label: 'Rizky', cls: '', aria: 'Rizky, 0,8 kilometer dari grup, update 4 detik lalu' },
    yudha: { coord: [107.619655, -6.837928], initial: 'Y', label: 'Yudha', cls: '', aria: 'Yudha, 1,2 kilometer dari grup, update 6 detik lalu' },
    dika: { coord: [107.622066, -6.843286], initial: 'D', label: 'Dika', cls: 'marker--stale', aria: 'Dika, GPS lemah, 1,9 kilometer dari grup, update 1 menit lalu' },
    andra: { coord: [107.619941, -6.847232], initial: 'A', label: 'Andra', cls: 'marker--warn', aria: 'Andra, terpisah, 2,4 kilometer dari grup, update 1 menit lalu' }
  };

  let liveMap = null;
  let summaryMap = null;
  let liveReady = false;
  let summaryReady = false;
  let liveFailed = false;
  let currentStyle = 'dark';

  const DEFAULT_RACE_POINTS = [{ name: 'Lembang', coord: DESTINATION }];
  let racePoints = DEFAULT_RACE_POINTS.slice();
  let activeRoute = ROUTE;
  let livePointMarkers = [];
  let riderMarkers = {};
  let summaryPointMarkers = [];
  let summaryStartMarker = null;
  let summaryEndMarker = null;
  let routeSeq = 0;
  let routeOrigin = null;
  let routeAt = 0;
  let longRoute = false;

  function hasMapbox() {
    return !FORCE_FALLBACK && Boolean(window.mapboxgl && TOKEN);
  }

  function warn(message) {
    if (window.console && console.warn) console.warn('[RideTogether map] ' + message);
  }

  /* ---------------- shared map pieces ---------------- */

  function addRoute(map, opts) {
    const o = opts || {};
    const width = o.width || 4;
    const glow = o.glow || 15;
    if (map.getSource('rt-route')) return;

    map.addSource('rt-route', {
      type: 'geojson',
      data: {
        type: 'Feature',
        properties: {},
        geometry: { type: 'LineString', coordinates: activeRoute }
      }
    });

    map.addLayer({
      id: 'rt-route-glow',
      type: 'line',
      source: 'rt-route',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': '#EF4444',
        'line-width': glow,
        'line-opacity': 0.16,
        'line-blur': 6
      }
    });

    map.addLayer({
      id: 'rt-route',
      type: 'line',
      source: 'rt-route',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': '#EF4444',
        'line-width': width,
        'line-opacity': 0.95
      }
    });
  }

  function routeBounds() {
    const bounds = new mapboxgl.LngLatBounds();
    activeRoute.forEach(function (coord) { bounds.extend(coord); });
    return bounds;
  }

  function distanceMeters(a, b) {
    const R = 6371000;
    const lat1 = a[1] * Math.PI / 180;
    const lat2 = b[1] * Math.PI / 180;
    const dLat = lat2 - lat1;
    const dLon = (b[0] - a[0]) * Math.PI / 180;
    const h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function raceMarkerElement(point, index, summary) {
    const el = document.createElement('div');
    el.className = 'race-marker' + (summary ? ' race-marker--summary' : '');
    el.setAttribute('aria-label', 'Race point ' + (index + 1) + ': ' + point.name);
    el.innerHTML = '<span class="race-marker__pin">' + (index + 1) + '</span>' +
      (summary ? '' : '<span class="race-marker__label">' + escapeHtml(point.name) + '</span>');
    return el;
  }

  function addLiveRacePoints() {
    livePointMarkers.forEach(function (marker) { marker.remove(); });
    livePointMarkers = [];
    if (!liveMap) return;
    racePoints.forEach(function (point, index) {
      const marker = new mapboxgl.Marker({ element: raceMarkerElement(point, index, false), anchor: 'center' })
        .setLngLat(point.coord)
        .addTo(liveMap);
      livePointMarkers.push(marker);
    });
  }

  function addSummaryRacePoints() {
    summaryPointMarkers.forEach(function (marker) { marker.remove(); });
    summaryPointMarkers = [];
    if (!summaryMap) return;
    racePoints.forEach(function (point, index) {
      const marker = new mapboxgl.Marker({ element: raceMarkerElement(point, index, true), anchor: 'center' })
        .setLngLat(point.coord)
        .addTo(summaryMap);
      summaryPointMarkers.push(marker);
    });
  }

  function setRouteData(coords) {
    activeRoute = coords;
    const span = distanceMeters(activeRoute[0], activeRoute[activeRoute.length - 1]);
    longRoute = span > 3000;
    if (liveReady && liveMap && longRoute) {
      liveMap.fitBounds(routeBounds(), {
        padding: { top: 190, bottom: 120, left: 60, right: 60 },
        duration: 700
      });
    }
    [liveMap, summaryMap].forEach(function (map) {
      if (!map || !map.getSource) return;
      const source = map.getSource('rt-route');
      if (source) {
        source.setData({
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: activeRoute }
        });
      }
    });
    if (summaryStartMarker) summaryStartMarker.setLngLat(activeRoute[0]);
    if (summaryEndMarker) summaryEndMarker.setLngLat(activeRoute[activeRoute.length - 1]);
    updateNavCard();
    if (summaryReady) fitSummary();
  }

  function fitSummary() {
    if (!summaryMap || !summaryReady) return;
    summaryMap.fitBounds(routeBounds(), { padding: { top: 44, bottom: 108, left: 40, right: 40 }, duration: 0 });
  }

  async function updateRoute() {
    const seq = ++routeSeq;
    const points = racePoints.filter(function (p) { return p.coord; });
    if (!points.length) { setRouteData(ROUTE); return; }

    const origin = RIDERS.bagus.coord;
    routeOrigin = origin;
    routeAt = Date.now();
    const coords = [origin];
    points.forEach(function (point) {
      const last = coords[coords.length - 1];
      if (distanceMeters(last, point.coord) > 40) coords.push(point.coord);
    });
    if (coords.length < 2) { setRouteData(ROUTE); return; }
    if (!TOKEN) return;

    try {
      const url = 'https://api.mapbox.com/directions/v5/mapbox/driving/' +
        coords.map(function (c) { return c[0] + ',' + c[1]; }).join(';') +
        '?geometries=geojson&overview=full&access_token=' + encodeURIComponent(TOKEN);
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const geometry = data.routes && data.routes[0] && data.routes[0].geometry;
      if (!geometry || !geometry.coordinates || seq !== routeSeq) return;
      setRouteData(geometry.coordinates);
    } catch (err) {
      /* keep the current route when directions fail */
    }
  }

  function setRacePoints(points) {
    racePoints = (points || []).filter(function (p) { return p && p.coord; })
      .map(function (p) { return { name: p.name, coord: p.coord }; });
    syncNextPoint();
    updateNavCard();
    if (liveReady) {
      addLiveRacePoints();
      driveView(false);
    }
    if (summaryReady) {
      addSummaryRacePoints();
      fitSummary();
    }
    updateRoute();
  }

  function syncNextPoint() {
    const button = document.getElementById('mapNext');
    if (!button) return;
    const focus = document.getElementById('mapNextFocus');
    const point = racePoints[0];
    const pin = document.getElementById('mapNextPin');
    const name = document.getElementById('mapNextName');
    const meta = document.getElementById('mapNextMeta');
    button.hidden = false;

    if (!point) {
      if (focus) { focus.disabled = true; focus.setAttribute('aria-label', 'Tidak ada race point'); }
      if (pin) pin.textContent = '–';
      if (name) name.textContent = 'Touring bebas';
      if (meta) meta.textContent = 'Tanpa race point';
      return;
    }
    if (focus) { focus.disabled = false; focus.setAttribute('aria-label', 'Fokus ke ' + point.name); }
    if (pin) pin.textContent = '1';
    if (name) name.textContent = point.name;
    if (meta) {
      const km = distanceMeters(RIDERS.bagus.coord, point.coord) / 1000;
      meta.textContent = km.toFixed(1).replace('.', ',') + ' km dari posisimu';
    }
  }

  function focusRacePoint(index) {
    if (!liveReady) return false;
    const point = racePoints[index || 0];
    if (!point || !point.coord) return false;
    liveMap.flyTo({
      center: point.coord,
      zoom: 13.8,
      pitch: 0,
      bearing: 0,
      duration: 700,
      essential: true
    });
    return true;
  }

  function hidePoiLayers(map) {
    const style = map.getStyle();
    if (!style || !style.layers) return;
    style.layers.forEach(function (layer) {
      if (/poi|transit|airport/i.test(layer.id)) {
        try { map.setLayoutProperty(layer.id, 'visibility', 'none'); } catch (err) { /* noop */ }
      }
    });
  }

  /* Pull the Mapbox dark style toward the RideTogether surface tokens. */
  function tuneStyle(map) {
    const style = map.getStyle();
    if (!style || !style.layers) return;
    const set = function (id, prop, value) {
      try { map.setPaintProperty(id, prop, value); } catch (err) { /* layer may not exist */ }
    };
    style.layers.forEach(function (layer) {
      if (layer.type === 'background') {
        set(layer.id, 'background-color', '#0B0D10');
        return;
      }
      if (layer.id === 'water') set(layer.id, 'fill-color', '#10222B');
      if (layer.id === 'waterway') set(layer.id, 'line-color', '#15323E');
      if (layer.id === 'national-park') set(layer.id, 'fill-color', '#0F1A14');
      if (layer.id === 'landuse') set(layer.id, 'fill-color', '#10151C');
      if (layer.id === 'building') {
        set(layer.id, 'fill-color', '#141A22');
        set(layer.id, 'fill-outline-color', '#0B0D10');
      }
      if (layer.type === 'line' && /^road-/.test(layer.id)) {
        set(layer.id, 'line-color', '#242E3A');
      }
      if (layer.type === 'line' && /boundary/.test(layer.id)) {
        set(layer.id, 'line-color', '#2A313B');
      }
    });
  }

  function riderElement(key, rider) {
    const el = document.createElement('button');
    const isSelf = key === 'bagus';
    el.type = 'button';
    el.className = 'marker marker--mapbox ' + rider.cls;
    el.setAttribute('aria-label', rider.aria);
    el.innerHTML =
      '<span class="marker__pin' + (isSelf ? ' marker__pin--nav' : '') + '">' +
        (isSelf ? '<svg class="ic ic-20 ic--fill"><use href="#i-nav-arrow"/></svg>' : rider.initial) +
      '</span>' +
      (rider.cls.indexOf('warn') !== -1
        ? '<span class="marker__flag"><svg class="ic"><use href="#i-warning"/></svg></span>'
        : '') +
      '<span class="marker__label">' + rider.label + '</span>';
    el.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (window.__rt && window.__rt.openRider) window.__rt.openRider(key);
    });
    return el;
  }

  function add3DBuildings(map) {
    if (!map || map.getLayer('rt-3d-buildings')) return;
    const style = map.getStyle();
    if (!style || !style.sources || !style.sources.composite) return;
    const label = (style.layers || []).find(function (layer) { return layer.type === 'symbol'; });
    try {
      map.addLayer({
        id: 'rt-3d-buildings',
        type: 'fill-extrusion',
        source: 'composite',
        'source-layer': 'building',
        minzoom: 13,
        paint: {
          'fill-extrusion-color': '#1B2330',
          'fill-extrusion-opacity': 0.72,
          'fill-extrusion-height': ['coalesce', ['get', 'height'], 8],
          'fill-extrusion-base': ['coalesce', ['get', 'min_height'], 0]
        }
      }, label ? label.id : undefined);
    } catch (err) { /* style without building data */ }
  }

  function bearingDeg(a, b) {
    const toRad = Math.PI / 180;
    const lat1 = a[1] * toRad;
    const lat2 = b[1] * toRad;
    const dLon = (b[0] - a[0]) * toRad;
    const y = Math.sin(dLon) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  function formatMeters(meters) {
    if (!isFinite(meters) || meters <= 0) return '0 m';
    if (meters < 1000) return Math.max(50, Math.round(meters / 50) * 50) + ' m';
    return (meters / 1000).toFixed(1).replace('.', ',') + ' km';
  }

  function nextTurnInfo() {
    const route = activeRoute;
    const self = RIDERS.bagus.coord;
    let nearest = 0;
    let best = Infinity;
    route.forEach(function (coord, index) {
      const d = distanceMeters(self, coord);
      if (d < best) { best = d; nearest = index; }
    });

    for (let i = nearest + 2; i < route.length - 1; i++) {
      const b1 = bearingDeg(route[i - 2], route[i - 1]);
      const b2 = bearingDeg(route[i - 1], route[i]);
      const diff = ((b2 - b1 + 540) % 360) - 180;
      if (Math.abs(diff) >= 32) {
        const distance = distanceMeters(self, route[i - 1]);
        if (distance < 40) continue;
        return {
          distance: distance,
          text: diff > 0 ? 'Belok kanan' : 'Belok kiri',
          icon: diff > 0 ? '#i-turn-right' : '#i-turn-left'
        };
      }
    }

    return {
      distance: Math.min(800, Math.max(120, distanceMeters(self, route[route.length - 1]))),
      text: 'Lurus',
      icon: '#i-straight'
    };
  }

  function updateNavCard() {
    const card = document.getElementById('navCard');
    if (!card) return;
    const target = racePoints[0];
    if (!target) { card.hidden = true; return; }
    card.hidden = false;

    const self = RIDERS.bagus.coord;
    const direct = distanceMeters(self, target.coord);
    const destName = document.getElementById('navDestName');
    const destDistance = document.getElementById('navDestDistance');
    const eta = document.getElementById('navEta');
    if (destName) {
      // Long POI names do not fit the compact nav row; the rider sheet still shows them.
      destName.textContent = target.name;
      destName.hidden = String(target.name || '').length > 14;
    }
    if (destDistance) destDistance.textContent = formatMeters(direct);
    if (eta) eta.textContent = String(Math.max(1, Math.round(direct / 1000 / 35 * 60)));

    let turn = nextTurnInfo();
    if (turn.distance > direct + 40) {
      turn = { distance: direct, text: 'Lurus', icon: '#i-straight' };
    }
    const turnDistance = document.getElementById('navTurnDistance');
    const turnText = document.getElementById('navTurnText');
    const turnIcon = document.getElementById('navTurnIcon');
    if (turnDistance) turnDistance.textContent = formatMeters(turn.distance);
    if (turnText) turnText.textContent = turn.text;
    if (turnIcon) turnIcon.setAttribute('href', turn.icon);
  }

  /* Driving camera: look ahead from the rider, heading-up and tilted. */
  function driveView(animate) {
    if (!liveMap) return false;
    liveMap.easeTo({
      center: RIDERS.bagus.coord,
      zoom: 15.8,
      pitch: 52,
      bearing: 18,
      duration: animate ? 900 : 0,
      essential: true
    });
    return true;
  }

  function setSelfPosition(coord) {
    if (!coord || !isFinite(coord[0]) || !isFinite(coord[1])) return false;
    RIDERS.bagus.coord = coord;
    const marker = riderMarkers.bagus;
    if (marker) marker.setLngLat(coord);
    if (liveMap && liveMap.isStyleLoaded() && !longRoute) {
      liveMap.easeTo({ center: coord, duration: 700, essential: true });
    }
    updateNavCard();
    syncNextPoint();
    if (!routeOrigin || distanceMeters(routeOrigin, coord) > 200 || Date.now() - routeAt > 60000) {
      updateRoute();
    }
    return true;
  }

  function clearSimulatedRiders() {
    ['rizky', 'yudha', 'dika', 'andra'].forEach(function (key) {
      if (riderMarkers[key]) riderMarkers[key].remove();
      delete riderMarkers[key];
      delete RIDERS[key];
    });
  }

  function setLiveRiders(list, replaceSimulated) {
    if (replaceSimulated) clearSimulatedRiders();
    if (!liveMap || !liveReady) return false;
    (list || []).forEach(function (rider) {
      if (!rider || !rider.key || !rider.coord) return;
      const key = String(rider.key);
      if (key === 'bagus') return;
      if (!RIDERS[key]) {
        RIDERS[key] = {
          coord: rider.coord,
          initial: String(rider.name || 'R').trim().charAt(0).toUpperCase() || 'R',
          label: rider.name || 'Rider',
          cls: '',
          aria: (rider.name || 'Rider') + ', posisi live'
        };
        riderMarkers[key] = new mapboxgl.Marker({ element: riderElement(key, RIDERS[key]), anchor: 'center' })
          .setLngLat(rider.coord)
          .addTo(liveMap);
      } else {
        RIDERS[key].coord = rider.coord;
        if (rider.name) {
          RIDERS[key].label = rider.name;
          RIDERS[key].aria = rider.name + ', posisi live';
        }
        if (riderMarkers[key]) riderMarkers[key].setLngLat(rider.coord);
      }
    });
    return true;
  }

  function markReady(kind) {
    if (kind === 'live') {
      liveReady = true;
      const wrap = document.getElementById('mapWrap');
      if (wrap) wrap.classList.add('is-mapbox');
      const source = document.getElementById('mapSource');
      if (source) source.hidden = true;
      const credit = document.getElementById('mapCredit');
      if (credit) credit.hidden = false;
    } else {
      summaryReady = true;
      const wrap = document.getElementById('summaryRoute');
      if (wrap) wrap.classList.add('is-mapbox');
      const credit = document.getElementById('summaryCredit');
      if (credit) credit.hidden = false;
    }
  }

  /* ---------------- live map ---------------- */

  function syncMarkerLabels() {
    const wrap = document.getElementById('mapWrap');
    if (!wrap || !liveMap) return;
    wrap.classList.toggle('map-zoomed-out', liveMap.getZoom() < 12.8);
  }

  function initLive() {
    const container = document.getElementById('liveMap');
    if (!container || !hasMapbox() || liveFailed) return;
    if (liveMap) { liveMap.resize(); return; }

    mapboxgl.accessToken = TOKEN;
    liveMap = new mapboxgl.Map({
      container: container,
      style: DARK_STYLE,
      center: [107.6205, -6.834],
      zoom: 13.2,
      attributionControl: false,
      logoPosition: 'bottom-left',
      dragRotate: false,
      pitchWithRotate: false
    });

    liveMap.on('load', function () {
      liveMap.resize();
      hidePoiLayers(liveMap);
      tuneStyle(liveMap);
      add3DBuildings(liveMap);
      addRoute(liveMap, { width: 5.5, glow: 20 });
      addLiveRacePoints();

      Object.keys(RIDERS).forEach(function (key) {
        riderMarkers[key] = new mapboxgl.Marker({ element: riderElement(key, RIDERS[key]), anchor: 'center' })
          .setLngLat(RIDERS[key].coord)
          .addTo(liveMap);
      });

      // Destination stays off the live view so the group remains the focus.
      // It is shown on the ride summary instead.

      driveView(false);
      updateNavCard();
      markReady('live');
      liveMap.on('zoom', syncMarkerLabels);
      syncMarkerLabels();
      syncNextPoint();
    });

    liveMap.on('error', function (event) {
      if (!liveReady && !liveFailed) {
        liveFailed = true;
        warn('map gagal dimuat; memakai peta demo. ' + (event && event.error ? event.error.message : ''));
      }
    });
  }

  function fitLive(animate) {
    if (!liveMap) return;
    const bounds = new mapboxgl.LngLatBounds();
    Object.keys(RIDERS).forEach(function (key) { bounds.extend(RIDERS[key].coord); });
    liveMap.fitBounds(bounds, {
      padding: { top: 180, bottom: 92, left: 58, right: 70 },
      maxZoom: 14.4,
      duration: animate ? 700 : 0
    });
  }

  /* ---------------- summary map ---------------- */

  function initSummary() {
    const container = document.getElementById('summaryMap');
    if (!container || !hasMapbox()) return;
    if (summaryMap) { summaryMap.resize(); return; }

    mapboxgl.accessToken = TOKEN;
    summaryMap = new mapboxgl.Map({
      container: container,
      style: DARK_STYLE,
      bounds: routeBounds(),
      fitBoundsOptions: { padding: { top: 44, bottom: 108, left: 40, right: 40 } },
      interactive: false,
      attributionControl: false,
      logoPosition: 'bottom-left'
    });

    summaryMap.on('load', function () {
      summaryMap.resize();
      hidePoiLayers(summaryMap);
      tuneStyle(summaryMap);
      addRoute(summaryMap, { width: 4, glow: 14 });
      addSummaryRacePoints();

      const start = document.createElement('span');
      start.className = 'summary-dot';
      summaryStartMarker = new mapboxgl.Marker({ element: start, anchor: 'center' })
        .setLngLat(activeRoute[0]).addTo(summaryMap);

      if (!racePoints.length) {
        const end = document.createElement('span');
        end.className = 'summary-dot summary-dot--end';
        summaryEndMarker = new mapboxgl.Marker({ element: end, anchor: 'center' })
          .setLngLat(activeRoute[activeRoute.length - 1]).addTo(summaryMap);
      }

      markReady('summary');
    });
  }

  /* ---------------- public API ---------------- */

  function enter(screen) {
    if (screen === 'map') {
      window.requestAnimationFrame(function () {
        if (!liveMap) initLive();
        else if (liveReady) liveMap.resize();
      });
    }
    if (screen === 'summary') {
      window.requestAnimationFrame(function () {
        if (!summaryMap) initSummary();
        else if (summaryReady) summaryMap.resize();
      });
    }
  }

  function recenter() {
    if (!liveReady) return false;
    return driveView(true);
  }

  function refresh() {
    if (!liveReady) return false;
    liveMap.resize();
    return driveView(false);
  }

  function toggleLayer(button) {
    if (!liveReady) return false;
    currentStyle = currentStyle === 'dark' ? 'satellite' : 'dark';
    const styleUrl = currentStyle === 'dark' ? DARK_STYLE : SATELLITE_STYLE;
    if (button) button.classList.toggle('is-active', currentStyle === 'dark');
    liveMap.setStyle(styleUrl);

    liveMap.once('style.load', function () {
      hidePoiLayers(liveMap);
      if (currentStyle === 'dark') {
        tuneStyle(liveMap);
        add3DBuildings(liveMap);
      }
      addRoute(liveMap, { width: 5.5, glow: 20 });
      driveView(false);
    });
    return currentStyle;
  }

  window.RTMap = {
    enter: enter,
    recenter: recenter,
    refresh: refresh,
    toggleLayer: toggleLayer,
    setRacePoints: setRacePoints,
    setSelfPosition: setSelfPosition,
    setLiveRiders: setLiveRiders,
    focusRacePoint: focusRacePoint,
    hasMapbox: hasMapbox,
    get map() { return liveMap; },
    get ready() { return liveReady; }
  };

  if (!hasMapbox()) {
    warn('token Mapbox belum diisi — peta demo SVG dipakai.');
  }
})();
