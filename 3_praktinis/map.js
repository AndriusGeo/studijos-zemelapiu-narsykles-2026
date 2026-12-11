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

// map.on("click", (e) => {
//   new maplibregl.Popup()
//     .setLngLat(e.lngLat)
//     .setText(`Coordinates: ${e.lngLat}`)
//     .addTo(map);
// });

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

/*
  Objektų identifikavimo funkcionalumas
*/

// Įvykio užregistravimas

map.on("click", async (e) => {
  const wmsResults = await identifyWms(e.point);
  const pmtilesResults = identifyPmtiles(e.point);
  const results = pmtilesResults.concat(wmsResults);

  new maplibregl.Popup()
    .setLngLat(e.lngLat)
    .setHTML(createPopupHtml(results))
    .setMaxWidth("400px")
    .addTo(map);
});

function createPopupHtml(results) {
  if (results.length === 0) {
    return `<p class="mb-0">Šioje vietoje objektų nerasta.</p>`;
  }
  let html = `<div class="popup-content overflow-y-auto">`;
  for (const result of results) {
    html += `<h3 class="text-sm fw-semibold mt-2 mb-1">${result.layerName}</h3>`;
    html += `<table class="table table-sm table-striped text-xs">`;
    for (const name in result.properties) {
      const value = result.properties[name];
      if (value === null) {
        continue;
      }
      html += `<tr><th>${name}</th><td>${value}</td></tr>`;
    }
    html += `</table>`;
  }
  html += `</div>`;
  return html;
}

// WMS identifikavimas

function getFeatureInfoUrl(wmsUrl, point) {
  // Mažas 11x11 pikselių kvadratas aplink paspaustą tašką
  const southWest = map.unproject([point.x - 5, point.y + 5]);
  const northEast = map.unproject([point.x + 5, point.y - 5]);

  const url = new URL(wmsUrl);
  url.searchParams.set("REQUEST", "GetFeatureInfo");
  url.searchParams.set("QUERY_LAYERS", url.searchParams.get("LAYERS"));
  url.searchParams.set("INFO_FORMAT", "application/json");
  url.searchParams.set("FEATURE_COUNT", "10");
  url.searchParams.set("CRS", "EPSG:4326");
  url.searchParams.set(
    "bbox",
    `${southWest.lat},${southWest.lng},${northEast.lat},${northEast.lng}`,
  );
  url.searchParams.set("WIDTH", "11");
  url.searchParams.set("HEIGHT", "11");
  url.searchParams.set("I", "5");
  url.searchParams.set("J", "5");
  return url;
}

const wmsLayers = [wmsLayerStat, wmsLayerGyv, wmsLayerStvk, wmsLayerBokstai];

async function identifyWms(point) {
  const results = [];
  for (const checkbox of wmsLayers) {
    // Praleidžiame sluoksnius, kurių nėra žemėlapyje
    if (!map.getLayer(checkbox.value)) {
      continue;
    }
    try {
      const response = await fetch(getFeatureInfoUrl(checkbox.value, point));
      const data = await response.json();
      for (const feature of data.features) {
        results.push({
          layerName: checkbox.labels[0].textContent,
          properties: feature.properties,
        });
      }
    } catch (error) {
      console.error(`Nepavyko identifikuoti sluoksnio ${checkbox.id}`, error);
    }
  }

  return results;
}

// PMTiles identifikavimas

function identifyPmtiles(point) {
  const results = [];
  if (!map.getLayer("deklaruoti_gyventojai")) {
    return results;
  }
  const features = map.queryRenderedFeatures(point, {
    layers: ["deklaruoti_gyventojai"],
  });
  for (const feature of features) {
    results.push({
      layerName: pmtilesLayerGyv.labels[0].textContent,
      properties: feature.properties,
    });
  }
  return results;
}
