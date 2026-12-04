# PMTiles paruošimas ir naudojimas

Šioje instrukcijoje GeoJSON failą paversime PMTiles failu ir parodysime jį MapLibre žemėlapių naršyklėje.

## Turinys

1. [Paruošti PMTiles](#paruošti-pmtiles)
2. [Naudoti PMTiles MapLibre žemėlapių naršyklėje](#naudoti-pmtiles-maplibre-žemėlapių-naršyklėje)

## Paruošti PMTiles

### 1. Atidarykite GDAL komandinę eilutę

Kartu su QGIS įdiegiama ir GDAL komandinė eilutė.

1. Atidarykite Windows **Start** meniu.
2. Raskite aplanką **QGIS 3.xx** (xx - jūsų QGIS versija).
3. Paleiskite **OSGeo4W Shell**.

Atsidarys juodas komandinės eilutės langas, kuriame jau veikia GDAL komandos (`ogr2ogr`, `ogrinfo` ir kt.).

### 2. Patikrinkite, ar GDAL palaiko PMTiles

Įveskite:

```
ogr2ogr --formats | findstr PMTiles
```

Jei viskas gerai, pamatysite tokią eilutę:

```
  PMTiles -vector- (rw+v): ProtoMap Tiles (*.pmtiles)
```

`rw` reiškia, kad formatą galima ir skaityti (read), ir rašyti (write).

Jei nieko neišvedama, jūsų GDAL versija per sena (PMTiles palaikomas nuo GDAL 3.8). Versiją patikrinsite su `ogr2ogr --version`. Tokiu atveju atnaujinkite QGIS.

### 3. Sukurkite PMTiles failą

Bendra komandos forma:

```
ogr2ogr -f PMTiles -dsco MINZOOM=0 -dsco MAXZOOM=14 -nln mylayer C:\data\output.pmtiles C:\data\input.geojson
```

Pavyzdys:

```
ogr2ogr -f PMTiles -dsco MINZOOM=0 -dsco MAXZOOM=14 -nln deklaruoti_gyventojai C:\data\deklaruoti_gyventojai.pmtiles C:\data\deklaruoti_gyventojai.geojson
```

Pakeiskite kelius į tuos, kur yra jūsų failas. Jei kelyje yra tarpų, apskliauskite jį kabutėmis, pvz. `"C:\Mano duomenys\failas.geojson"`.

#### Ką reiškia komanda

| Dalis                                   | Paaiškinimas                                                                                                                                                                                          |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ogr2ogr`                               | GDAL programa vektoriniams duomenims konvertuoti iš vieno formato į kitą.                                                                                                                             |
| `-f PMTiles`                            | Rezultato formatas (format) - PMTiles.                                                                                                                                                                |
| `-dsco MINZOOM=0`                       | `-dsco` reiškia _dataset creation option_ - papildomą nustatymą kuriamam failui. `MINZOOM=0` - mažiausias mastelio lygis, nuo kurio bus generuojamos plytelės (0 - visas pasaulis vienoje plytelėje). |
| `-dsco MAXZOOM=14`                      | Didžiausias mastelio lygis. 14 lygis atitinka maždaug gatvių detalumą. Kuo didesnis skaičius, tuo detalesni duomenys, bet didesnis failas ir ilgesnis generavimas.                                    |
| `-nln deklaruoti_gyventojai`            | _New layer name_ - sluoksnio pavadinimas PMTiles faile. Šį pavadinimą reikės nurodyti žemėlapio stiliuje kaip `source-layer`.                                                                         |
| `C:\data\deklaruoti_gyventojai.pmtiles` | Rezultato (išvesties) failas. **Pirmiau rašomas išvesties failas**,                                                                                                                                   |
| `C:\data\deklaruoti_gyventojai.geojson` | **po jo - pradinis (įvesties) failas.**                                                                                                                                                               |

Generavimas gali užtrukti nuo kelių sekundžių iki kelių minučių, priklausomai nuo duomenų kiekio.

### 4. Patikrinkite rezultatą

```
ogrinfo -so C:\data\deklaruoti_gyventojai.pmtiles
```

Išvestyje turėtumėte matyti `minzoom=0`, `maxzoom=14` ir sluoksnį:

```
1: deklaruoti_gyventojai (Multi Polygon)
```

Failą taip pat galite atidaryti QGIS programoje (nutempkite jį į QGIS langą) arba peržiūrėti svetainėje https://pmtiles.io.

## Naudoti PMTiles MapLibre žemėlapių naršyklėje

Sluoksnį pridėsime į `3_praktinis` projektą. MapLibre pats PMTiles failų neskaito, todėl prijungsime papildomą `pmtiles` biblioteką.

### 1. Įkelkite PMTiles failą į projektą

Sukurkite aplanką `3_praktinis/data` ir nukopijuokite į jį failą `deklaruoti_gyventojai.pmtiles`.

### 2. Prijunkite pmtiles biblioteką

`index.html` faile, `<head>` dalyje, po MapLibre stiliaus eilutės pridėkite:

```html
<script src="https://unpkg.com/pmtiles@3.2.0/dist/pmtiles.js"></script>
```

### 3. Užregistruokite pmtiles protokolą

`map.js` faile, iškart po `import` eilutės, pridėkite:

```js
const protocol = new pmtiles.Protocol();
maplibregl.addProtocol("pmtiles", protocol.tile);
```

Po šių eilučių MapLibre supras adresus, prasidedančius `pmtiles://`.

### 4. Pridėkite sluoksnio jungiklį

`index.html` faile, skiltyje **Teminiai žemėlapiai**, prie kitų jungiklių pridėkite:

```html
<div class="form-field form-field-card">
  <div class="switch switch-sm">
    <input type="checkbox" id="pmtilesLayerGyv" />
  </div>
  <div class="form-field-content">
    <label for="pmtilesLayerGyv" class="fw-medium">Deklaruoti gyventojai</label>
    <small class="form-text">Deklaruotų gyventojų skaičius gardelėse (PMTiles).</small>
  </div>
</div>
```

### 5. Pridėkite sluoksnio įjungimo funkciją

`map.js` failo pabaigoje pridėkite:

```js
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
    type: "fill",
    source: "deklaruoti_gyventojai",
    "source-layer": "deklaruoti_gyventojai",
    paint: {
      "fill-color": [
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
      "fill-opacity": 0.7,
    },
  });
}

const pmtilesLayerGyv = document.getElementById("pmtilesLayerGyv");
pmtilesLayerGyv.onchange = togglePmtilesLayer;
```

#### Ką reiškia kodas

| Dalis | Paaiškinimas |
| --- | --- |
| `type: "vector"` | PMTiles faile yra vektorinės plytelės. |
| `url: pmtiles://...` | Pilnas PMTiles failo adresas su `pmtiles://` priekyje. `new URL(...)` santykinį kelią `data/...` paverčia pilnu adresu. Mažiausią ir didžiausią mastelio lygį MapLibre perskaito iš paties failo. |
| `type: "fill"` | Poligonai piešiami užpildyti spalva. |
| `"source-layer"` | Sluoksnio pavadinimas PMTiles faile - tas pats, kurį nurodėte su `-nln`. |
| `paint` | Sluoksnio išvaizda: užpildo spalva ir permatomumas. |
| `["step", ["get", "gyv_sk"], ...]` | Spalva parenkama pagal atributo `gyv_sk` reikšmę. Pirmoji spalva taikoma reikšmėms iki pirmos ribos, toliau eina poros „riba, spalva“: nuo tos ribos naudojama nurodyta spalva. |

Spalvų klasės (6 spalvų [ColorBrewer](https://colorbrewer2.org/#type=sequential&scheme=YlOrRd&n=6) skalė „YlOrRd“, įprasta gyventojų skaičiui rodyti):

| Gyventojų skaičius | Spalva |
| --- | --- |
| 1-10 | `#ffffb2` |
| 11-50 | `#fed976` |
| 51-250 | `#feb24c` |
| 251-1000 | `#fd8d3c` |
| 1001-5000 | `#f03b20` |
| daugiau nei 5000 | `#bd0026` |

### 6. Atidarykite žemėlapį

Žemėlapį atidarykite per vietinį serverį (pvz., VS Code **Live Server**), o ne dukart spustelėję `index.html`. PMTiles failas skaitomas dalimis per HTTP, todėl tiesiai iš disko (`file://`) jis neveiks.

Įjunkite jungiklį **Deklaruoti gyventojai** - žemėlapyje turėtų atsirasti gardelės, nuspalvintos nuo geltonos (mažai gyventojų) iki tamsiai raudonos (daug gyventojų).
