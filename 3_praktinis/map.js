import * as maplibregl from "https://unpkg.com/maplibre-gl@^6.18.0/dist/maplibre-gl.mjs";

const map = new maplibregl.Map({
  container: "map",
  style: "../1_praktinis/basemapTopo.json",
  hash: true,
  center: [23.822, 55.297],
  zoom: 7,
});

map.on("click", (e) => {
  new maplibregl.Popup()
    .setLngLat(e.lngLat)
    .setText(`Coordinates: ${e.lngLat}`)
    .addTo(map);
});

function toggleWmsLayer(wmsSource) {
  const url = wmsSource.target.value;
  if (!wmsSource.target.checked) {
    map.removeLayer(url);
    map.removeSource(url);
    return;
  }
  map.addSource(url, {
    type: "raster",
    tiles: [url],
    tileSize: 256,
  });
  map.addLayer({
    id: url,
    type: "raster",
    source: url,
    paint: {},
  });
}

// Funkcija skirta perjungti foninius zemelapius
function changeBaseMap(event) {
  console.log(event.target.value);
  map.setStyle(`../1_praktinis/${event.target.value}.json`);
}

// Basemap configuration
const basemapTopo = document.getElementById("basemapTopo");
const basemapNatural = document.getElementById("basemapNatural");
const basemapOverview = document.getElementById("basemapOverview");

basemapTopo.onchange = changeBaseMap;
basemapNatural.onchange = changeBaseMap;
basemapOverview.onchange = changeBaseMap;

// WMS layers configuration
const wmsLayerStat = document.getElementById("wmsLayerStat");
const wmsLayerGyv = document.getElementById("wmsLayerGyv");
const wmsLayerBokstai = document.getElementById("wmsLayerBokstai");
const wmsLayerStvk = document.getElementById("wmsLayerStvk");

wmsLayerStat.onchange = toggleWmsLayer;
wmsLayerGyv.onchange = toggleWmsLayer;
wmsLayerBokstai.onchange = toggleWmsLayer;
wmsLayerStvk.onchange = toggleWmsLayer;
