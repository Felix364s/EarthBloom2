// app.js

// Inicializar mapa
const map = L.map("map").setView([15.5, -90.25], 7);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);

// Dibujar polígonos
const drawnItems = new L.FeatureGroup();
map.addLayer(drawnItems);

const drawControl = new L.Control.Draw({
  edit: { featureGroup: drawnItems },
  draw: { marker: false, circle: false, polyline: false, rectangle: false, circlemarker: false }
});
map.addControl(drawControl);

// Evento cuando se termina de dibujar un polígono
map.on(L.Draw.Event.CREATED, async function (event) {
  const layer = event.layer;
  drawnItems.addLayer(layer);

  const geojson = layer.toGeoJSON();
  console.log("📌 GeoJSON seleccionado:", geojson);

  try {
    // Petición al backend
    console.log("📤 Enviando a /ndvi-stats...");
    const statsResponse = await fetch("http://localhost:3000/ndvi-stats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        input: {
          bounds: { geometry: geojson.geometry },
          data: [{
            type: "S2L2A",
            dataFilter: {
              timeRange: {
                from: "2025-06-01T00:00:00Z",
                to: "2025-09-29T23:59:59Z"
              }
            }
          }]
        },
        aggregation: {
          timeRange: {
            from: "2025-06-01T00:00:00Z",
            to: "2025-09-29T23:59:59Z"
          },
          aggregationInterval: { of: "P1D" },
          resx: 20,
          resy: 20
        }
      })
    });

    const statsJson = await statsResponse.json();
    console.log("📊 Respuesta Stats:", statsJson);

    if (statsJson.error) {
      throw new Error("Statistics API: " + statsJson.error.message);
    }

    // Validar que existan datos antes de leer
    if (
      statsJson.data &&
      statsJson.data[0] &&
      statsJson.data[0].outputs &&
      statsJson.data[0].outputs.default &&
      statsJson.data[0].outputs.default.bands &&
      statsJson.data[0].outputs.default.bands.B0
    ) {
      const stats = statsJson.data[0].outputs.default.bands.B0.stats;
      document.getElementById("avg").textContent = stats.mean.toFixed(3);
      document.getElementById("min").textContent = stats.min.toFixed(3);
      document.getElementById("max").textContent = stats.max.toFixed(3);
    } else {
      console.warn("⚠️ No se encontraron estadísticas en la respuesta.");
    }
  } catch (err) {
    console.error("❌ NDVI stats error:", err);
    alert("No se pudieron leer estadísticas NDVI (revisa consola)");
  }
});
