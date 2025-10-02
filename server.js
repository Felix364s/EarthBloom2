// server.js
import express from "express";
import fetch from "node-fetch";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

// 🔑 Tu API Key de Sentinel Hub
const CLIENT_ID = "555b99de-06c6-451e-9c54-7f61ebfa78f5";
const CLIENT_SECRET = "D4t7j89Fn0kEAYf4UAMBoOIUF6Rs34y1";

async function getAccessToken() {
  const response = await fetch("https://services.sentinel-hub.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=client_credentials&client_id=${CLIENT_ID}&client_secret=${CLIENT_SECRET}`,
  });

  const data = await response.json();
  return data.access_token;
}

app.post("/ndvi-stats", async (req, res) => {
  try {
    console.log("📩 Body recibido en /ndvi-stats:", JSON.stringify(req.body, null, 2));

    const token = await getAccessToken();

    // 🔥 Aquí forzamos que el evalscript SIEMPRE se mande bien desde el backend
    const body = {
      input: req.body.input,
      data: req.body.input.data, // 👈 corregido: data está dentro de input
      aggregation: req.body.aggregation,
      evalscript: `//VERSION=3
function setup() {
  return {
    input: ["B04", "B08"],
    output: { bands: 1, sampleType: "FLOAT32" }
  };
}
function evaluatePixel(sample) {
  let ndvi = (sample.B08 - sample.B04) / (sample.B08 + sample.B04);
  return [ndvi];
}`,
    };

    console.log("📤 Enviando a Sentinel:", JSON.stringify(body, null, 2));

    const response = await fetch("https://services.sentinel-hub.com/api/v1/statistics", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    console.log("📊 Respuesta Stats:", JSON.stringify(data, null, 2));

    res.json(data);
  } catch (error) {
    console.error("❌ Error en /ndvi-stats:", error);
    res.status(500).json({ error: error.message });
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`✅ Servidor corriendo en http://localhost:${PORT}`);
});
