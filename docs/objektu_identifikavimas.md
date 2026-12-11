# Objektų identifikavimas

Šioje instrukcijoje į `3_praktinis` žemėlapį pridėsime objektų identifikavimą: paspaudus ant žemėlapio, atsidarys langelis (popup) su paspausto objekto atributais iš WMS ir PMTiles sluoksnių.

## Turinys

1. [Kodėl WMS ir PMTiles identifikuojami skirtingai](#kodėl-wms-ir-pmtiles-identifikuojami-skirtingai)
2. [Paspaudimo įvykis](#1-paspaudimo-įvykis)
3. [WMS identifikavimas](#2-wms-identifikavimas)
4. [PMTiles identifikavimas](#3-pmtiles-identifikavimas)
5. [Rezultatų langelis (popup)](#4-rezultatų-langelis-popup)
6. [Patikrinimas](#5-patikrinimas)
7. [Svarbu žinoti](#svarbu-žinoti)

## Kodėl WMS ir PMTiles identifikuojami skirtingai

**WMS** serveris naršyklei siunčia tik **paveikslėlį** (PNG). Paveikslėlyje yra tik spalvoti taškai, jame nėra informacijos apie objektus. Norėdami sužinoti, kas yra paspaustoje vietoje, turime **paklausti serverio** atskira užklausa `GetFeatureInfo`: „kas yra šiame taške?“. Serveris patikrina savo duomenis ir atsiunčia atsakymą.

**PMTiles** sluoksnyje yra **vektoriniai duomenys**: geometrija kartu su atributais jau atsiųsti į naršyklę. Todėl nieko klausti nereikia. MapLibre funkcija `queryRenderedFeatures` iš karto suranda objektus, kurie nupiešti paspaustoje vietoje.

| | WMS | PMTiles |
| --- | --- | --- |
| Ką gauna naršyklė | Paveikslėlį | Vektorinius duomenis su atributais |
| Kaip identifikuojama | Siunčiama `GetFeatureInfo` užklausa į serverį | `map.queryRenderedFeatures(...)` naršyklėje |
| Ar reikia interneto ryšio identifikavimui | Taip, kiekvienam paspaudimui | Ne, duomenys jau atsiųsti |
| Greitis | Reikia palaukti serverio atsakymo | Iš karto |
| Ką turi leisti serveris | Sluoksnis turi būti identifikuojamas (`queryable`), serveris turi leisti užklausas iš kitų svetainių (CORS) | Nieko papildomai |

Kadangi WMS atsakymo reikia palaukti, WMS kode naudosime `async` ir `await`. `await` reiškia „palauk, kol ateis atsakymas, ir tik tada eik toliau“.

Visą naują kodą rašysime `3_praktinis/map.js` failo **pabaigoje**, po visų esamų sluoksnių jungiklių.

## 1. Paspaudimo įvykis

Pirmiausia pasiruošime vietą, kur bus apdorojamas paspaudimas ant žemėlapio.

### 1.1. Ištrinkite seną paspaudimo kodą

`map.js` failo pradžioje yra kodas, kuris paspaudus rodo koordinates. Jį ištrinkite, nes jį pakeis identifikavimas:

```js
map.on("click", (e) => {
  new maplibregl.Popup()
    .setLngLat(e.lngLat)
    .setText(`Coordinates: ${e.lngLat}`)
    .addTo(map);
});
```

### 1.2. Pridėkite naują paspaudimo įvykį

`map.js` failo pabaigoje pridėkite:

```js
map.on("click", (e) => {
  console.log("Taškas ekrane:", e.point);
  console.log("Koordinatės:", e.lngLat);
});
```

| Dalis | Paaiškinimas |
| --- | --- |
| `map.on("click", ...)` | Kodas vykdomas kiekvieną kartą paspaudus ant žemėlapio. |
| `e.point` | Paspaudimo vieta ekrane pikseliais (`x` - nuo kairės, `y` - nuo viršaus). Jos reikės abiem identifikavimo būdams. |
| `e.lngLat` | Paspaudimo vieta žemėlapio koordinatėmis (ilguma, platuma). Jos reikės langeliui parodyti. |
| `console.log(...)` | Išveda tekstą į naršyklės konsolę. Konsolę atidarysite paspaudę **F12** ir pasirinkę skiltį **Console**. |

Atidarykite žemėlapį, paspauskite ant jo ir konsolėje patikrinkite, ar matote koordinates.

## 2. WMS identifikavimas

### 2.1. Sudarykite GetFeatureInfo užklausos adresą

WMS sluoksnio adresas jau yra jungiklio `value` atribute `index.html` faile. Tai `GetMap` užklausa (paveikslėliui gauti). `GetFeatureInfo` užklausą sudarysime iš to paties adreso, tik pakeisime kelis parametrus.

`map.js` failo pabaigoje, **prieš** `map.on("click", ...)`, pridėkite:

```js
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
```

#### Ką reiškia kodas

Įsivaizduokite, kad paprašome serverio labai mažo 11x11 pikselių paveikslėlio aplink paspaustą vietą ir paklausiame: „kas yra šio paveikslėlio viduriniame pikselyje?“.

| Dalis | Paaiškinimas |
| --- | --- |
| `map.unproject([x, y])` | Ekrano tašką (pikseliais) paverčia koordinatėmis. Taip gauname kvadrato pietvakarių ir šiaurės rytų kampus, 5 pikseliai į kiekvieną pusę nuo paspaudimo. |
| `new URL(wmsUrl)` | Paverčia adreso tekstą objektu, kurio parametrus galima patogiai keisti. |
| `searchParams.set(pavadinimas, reikšmė)` | Pakeičia parametro reikšmę adrese (arba prideda, jei tokio parametro nebuvo). |
| `REQUEST=GetFeatureInfo` | Vietoje paveikslėlio prašome informacijos apie objektus. |
| `QUERY_LAYERS` | Kuriuos sluoksnius tikrinti. Imame tą patį, kas parašyta `LAYERS`. |
| `INFO_FORMAT=application/json` | Atsakymo formatas. JSON lengviausia skaityti JavaScript kode. |
| `FEATURE_COUNT=10` | Kiek daugiausiai objektų grąžinti. Jei nenurodysite, dažnai grąžinamas tik 1 objektas. |
| `CRS=EPSG:4326` | Koordinatės nurodomos laipsniais (platuma, ilguma), tokiomis pat, kokias grąžina `map.unproject`. |
| `bbox` | Kvadrato ribos. WMS 1.3.0 versijoje su `EPSG:4326` tvarka yra **platuma, ilguma** (`lat,lng`), o ne atvirkščiai. Parametras rašomas mažosiomis raidėmis, kaip ir sluoksnio adrese, kad būtų pakeista esama reikšmė, o ne pridėta antra. |
| `WIDTH`, `HEIGHT` | Įsivaizduojamo paveikslėlio dydis pikseliais (11x11). |
| `I`, `J` | Kurį pikselį tikrinti: 5 stulpelis ir 5 eilutė (skaičiuojama nuo 0), t. y. paveikslėlio vidurys, ten, kur paspaudėte. |

### 2.2. Užklauskite įjungtų WMS sluoksnių

Toliau, po `getFeatureInfoUrl` funkcija, pridėkite:

```js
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
```

#### Ką reiškia kodas

| Dalis | Paaiškinimas |
| --- | --- |
| `wmsLayers` | Visų WMS jungiklių sąrašas. Pridėję naują WMS sluoksnį, įrašykite jo jungiklį ir čia. |
| `async function` | Funkcija, kurioje galima laukti serverio atsakymo su `await`. |
| `map.getLayer(checkbox.value)` | Tikrina, ar sluoksnis yra žemėlapyje. Išjungtų sluoksnių serverio neklausiame. |
| `fetch(adresas)` | Išsiunčia užklausą serveriui. |
| `await response.json()` | Palaukia atsakymo ir paverčia jį JavaScript objektu. |
| `data.features` | Rastų objektų sąrašas. Kiekvieno objekto atributai yra `feature.properties`. |
| `checkbox.labels[0].textContent` | Jungiklio pavadinimas (pvz., „Valstybiniai draustiniai“). Jį rodysime langelyje. |
| `results.push({...})` | Į rezultatų sąrašą įdeda sluoksnio pavadinimą ir objekto atributus. |
| `try { ... } catch (error) { ... }` | Jei vienas serveris neatsako arba grąžina klaidą, ji parašoma konsolėje, o kiti sluoksniai vis tiek identifikuojami. |

### 2.3. Iškvieskite WMS identifikavimą paspaudus

Pakeiskite 1.2 žingsnyje pridėtą `map.on("click", ...)` šiuo kodu:

```js
map.on("click", async (e) => {
  const wmsResults = await identifyWms(e.point);
  console.log("WMS rezultatai:", wmsResults);
});
```

Patikrinkite: įjunkite **Valstybiniai draustiniai**, paspauskite ant draustinio ir konsolėje pažiūrėkite, ar matote jo atributus.

`map.js` faile turi likti tik vienas `map.on("click", ...)`. Jei paliksite kelis, paspaudus bus vykdomi visi.

## 3. PMTiles identifikavimas

### 3.1. Suraskite objektus paspaustoje vietoje

Po `identifyWms` funkcija pridėkite:

```js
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
```

#### Ką reiškia kodas

| Dalis | Paaiškinimas |
| --- | --- |
| `map.getLayer("deklaruoti_gyventojai")` | Jei sluoksnis išjungtas, grąžinamas tuščias sąrašas. |
| `map.queryRenderedFeatures(point, {...})` | Suranda objektus, kurie nupiešti nurodytame ekrano taške. Serverio neklausiama, todėl nereikia `async` ir `await`. |
| `layers: ["deklaruoti_gyventojai"]` | Ieškome tik šiame sluoksnyje. Be šio nustatymo būtų grąžinti ir foninio žemėlapio objektai (keliai, pastatai ir t. t.). |
| `feature.properties` | Objekto atributai, pvz., `gyv_sk`. |

Rezultatai sudedami tokiu pat pavidalu (`layerName` ir `properties`), kaip ir WMS rezultatai. Todėl langelyje juos galėsime rodyti vienodai.

### 3.2. Sujunkite WMS ir PMTiles rezultatus

Pakeiskite `map.on("click", ...)`:

```js
map.on("click", async (e) => {
  const wmsResults = await identifyWms(e.point);
  const pmtilesResults = identifyPmtiles(e.point);
  const results = pmtilesResults.concat(wmsResults);
  console.log("Visi rezultatai:", results);
});
```

`concat` sujungia du sąrašus į vieną.

Patikrinkite: įjunkite **Deklaruoti gyventojai**, paspauskite ant gardelės ir konsolėje pažiūrėkite, ar matote `gyv_sk` reikšmę.

## 4. Rezultatų langelis (popup)

### 4.1. Paverskite rezultatus HTML lentele

Po `identifyPmtiles` funkcija pridėkite:

```js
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
```

#### Ką reiškia kodas

| Dalis | Paaiškinimas |
| --- | --- |
| `results.length === 0` | Jei nieko nerasta, langelyje parodomas pranešimas. |
| `` `...${kintamasis}...` `` | Tekstas tarp kabučių `` ` `` su `${...}` viduje: į tekstą įrašoma kintamojo reikšmė. |
| `html += ...` | Prie esamo teksto prideda naują dalį. Taip eilutė po eilutės „surenkame“ HTML. |
| `for (const name in result.properties)` | Pereina per visus objekto atributus: `name` - atributo pavadinimas, `value` - jo reikšmė. |
| `value === null` | Tuščius atributus praleidžiame, kad lentelė būtų trumpesnė. |
| `<tr><th>...</th><td>...</td></tr>` | Viena lentelės eilutė: kairėje atributo pavadinimas, dešinėje reikšmė. |

Panaudotos Bootstrap klasės:

| Klasė | Ką daro |
| --- | --- |
| `table` | Bootstrap lentelės stilius. |
| `table-sm` | Kompaktiška lentelė (mažesni tarpai). |
| `table-striped` | Kas antra eilutė nuspalvinta, kad būtų lengviau skaityti. |
| `text-xs`, `text-sm` | Mažesnis šriftas. |
| `fw-semibold` | Paryškintas sluoksnio pavadinimas. |
| `mt-2`, `mb-1`, `mb-0` | Tarpai virš ir po elementu. |
| `overflow-y-auto` | Jei turinys netelpa, atsiranda vertikali slinkties juosta. |

### 4.2. Apribokite langelio aukštį

Kai kurie sluoksniai (pvz., draustiniai) turi kelias dešimtis atributų, todėl langelis gali tapti aukštesnis už ekraną. `style.css` faile pridėkite:

```css
.popup-content {
  max-height: 20rem;
}
```

Kartu su `overflow-y-auto` klase tai reiškia: langelis ne aukštesnis nei `20rem`, o likusį turinį galima slinkti.

### 4.3. Parodykite langelį paspaudus

Pakeiskite `map.on("click", ...)` galutine versija:

```js
map.on("click", async (e) => {
  const wmsResults = await identifyWms(e.point);
  const pmtilesResults = identifyPmtiles(e.point);
  const results = pmtilesResults.concat(wmsResults);

  new maplibregl.Popup({ maxWidth: "400px" })
    .setLngLat(e.lngLat)
    .setHTML(createPopupHtml(results))
    .addTo(map);
});
```

| Dalis | Paaiškinimas |
| --- | --- |
| `new maplibregl.Popup({ maxWidth: "400px" })` | Sukuria langelį. Numatytasis plotis (240px) lentelei per siauras, todėl leidžiame iki 400px. |
| `.setLngLat(e.lngLat)` | Langelis rodomas ten, kur paspaudėte. |
| `.setHTML(...)` | Langelio turinys - mūsų sukurta HTML lentelė. |
| `.addTo(map)` | Parodo langelį žemėlapyje. |

## 5. Patikrinimas

Žemėlapį atidarykite per vietinį serverį (pvz., VS Code **Live Server**), kaip ir PMTiles atveju.

1. Įjunkite **Valstybiniai draustiniai** ir paspauskite ant draustinio. Langelyje turi būti draustinio pavadinimas ir kiti atributai.
2. Įjunkite **Deklaruoti gyventojai** ir paspauskite ant gardelės. Langelyje turi būti gyventojų skaičius `gyv_sk`.
3. Paspauskite ten, kur abu sluoksniai persidengia. Langelyje turi būti dvi lentelės.
4. Išjunkite visus sluoksnius ir paspauskite. Turi būti rodoma „Šioje vietoje objektų nerasta.“

Jei kas nors neveikia, atidarykite konsolę (**F12** → **Console**) ir paskaitykite klaidas.

## Svarbu žinoti

- **WMS sluoksnis turi būti identifikuojamas.** Tai matyti serverio `GetCapabilities` atsakyme: sluoksnis turi `queryable="1"`. Savo QGIS projekte tai įjungiama **Project → Properties → Data Sources**, stulpelyje **Identifiable**.
- **Serveris turi palaikyti JSON formatą.** `GetCapabilities` atsakyme, `GetFeatureInfo` dalyje, turi būti `<Format>application/json</Format>`. Geoportal.lt ir QGIS Server jį palaiko.
- **CORS.** Naršyklė leidžia `fetch` užklausas į kitą svetainę (kitą adresą ar prievadą) tik tada, jei tas serveris atsakyme leidžia tai antrašte `Access-Control-Allow-Origin`. Geoportal.lt tai leidžia. Jei konsolėje matote klaidą su žodžiu **CORS**, serverio administratorius turi pridėti šią antraštę. `GetMap` paveikslėliams to nereikia, todėl gali būti, kad sluoksnis rodomas, bet neidentifikuojamas.
- **Išjungti WMS sluoksniai neklausiami**, todėl kuo daugiau sluoksnių įjungta, tuo ilgiau laukiama langelio.
- **PMTiles randami tik matomi objektai.** `queryRenderedFeatures` ieško tik tarp to, kas šiuo metu nupiešta ekrane. Jei sluoksnis tame mastelyje nerodomas, objektų nebus.
- **PMTiles yra tik tie atributai, kurie buvo įrašyti kuriant failą** su `ogr2ogr`. Jei atributo trūksta, jį reikia įtraukti į pradinį GeoJSON failą ir PMTiles sugeneruoti iš naujo.
- **Atributų pavadinimai rodomi taip, kaip jie įrašyti duomenyse** (pvz., `gyv_sk`). Gražesnius pavadinimus galima parinkti duomenų rengimo metu.

## Nuorodos

- [MapLibre Popup](https://maplibre.org/maplibre-gl-js/docs/API/classes/Popup/)
- [MapLibre queryRenderedFeatures](https://maplibre.org/maplibre-gl-js/docs/API/classes/Map/#queryrenderedfeatures)
- [QGIS Server WMS GetFeatureInfo](https://docs.qgis.org/latest/en/docs/server_manual/services/wms.html)
- [Bootstrap 6 lentelės](https://getbootstrap.com/docs/6.0/content/tables/)
