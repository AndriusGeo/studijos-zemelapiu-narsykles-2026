import * as maplibregl from "https://unpkg.com/maplibre-gl@^6.18.0/dist/maplibre-gl.mjs";

const protocol = new pmtiles.Protocol();
maplibregl.addProtocol("pmtiles", protocol.tile);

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

// Funkcija pridedant gyventoju statistikos pmtiles faila

function togglePmtilesLayer(event) {
  if (!event.target.checked) {
    map.removeLayer("deklaruoti_gyventojai");
    map.removeSource("deklaruoti_gyventojai");
    return;
  }
  const fileUrl = new URL("data/deklaruoti_gyventojai.pmtiles", location.href);
  map.addSource("deklaruoti_gyventojai", {
    type: "vector",
    url: `pmtiles://${fileUrl}`,
  });
  map.addLayer({
    id: "deklaruoti_gyventojai",
    type: "fill-extrusion",
    source: "deklaruoti_gyventojai",
    "source-layer": "deklaruoti_gyventojai",
    paint: {
      "fill-extrusion-color": [
        "step",
        ["get", "gyv_sk"],
        "#ffffb2",
        11,
        "#fed976",
        51,
        "#feb24c",
        251,
        "#fd8d3c",
        1001,
        "#f03b20",
        5001,
        "#bd0026",
      ],
      "fill-extrusion-opacity": 0.7,
      "fill-extrusion-height": ["get", "gyv_sk"],
    },
  });
}

const pmtilesLayerGyv = document.getElementById("pmtilesLayerGyv");
pmtilesLayerGyv.onchange = togglePmtilesLayer;
