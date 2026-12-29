window.initDinkesMap = function() {
  const el = document.getElementById("dinkes-satellite-map");
  if (!el) return;
  if (!window.L) {
    setTimeout(window.initDinkesMap, 300);
    return;
  }
  if (el._leaflet_id) return;

  const lat = -10.0885, lng = 123.8615;
  const map = L.map("dinkes-satellite-map", { scrollWheelZoom: false }).setView([lat, lng], 16);

  const hostEsri = ["https://server", "arcgisonline", "com"].join(".");
  const satTile = hostEsri + "/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
  const lblTile = hostEsri + "/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}";
  const osmTile = ["https://tile", "openstreetmap", "org/{z}/{x}/{y}.png"].join(".");

  const satGroup = L.layerGroup([
    L.tileLayer(satTile, { maxZoom: 18, attribution: "Satelit Esri" }),
    L.tileLayer(lblTile, { maxZoom: 18 })
  ]).addTo(map);

  const streetLayer = L.tileLayer(osmTile, { maxZoom: 19, attribution: "OpenStreetMap" });

  window.switchMapLayer = function(mode) {
    if (mode === "sat") { map.removeLayer(streetLayer); satGroup.addTo(map); }
    else { map.removeLayer(satGroup); streetLayer.addTo(map); }
  };

  const w = 22, h = 22;
  const pulseIcon = L.divIcon({
    className: "",
    html: '<div class="emerald-pulse"></div>',
    iconSize: [w, h],
    iconAnchor: [11, 11]
  });

  L.marker([lat, lng], { icon: pulseIcon }).addTo(map)
    .bindPopup('<div style="font-family:sans-serif;font-size:12px;"><b>Dinas Kesehatan, P2KB Kab. Kupang</b><br/>Jl. Timor Raya Km. 36, Naibonat</div>')
    .openPopup();
};
window.addEventListener("load", window.initDinkesMap);
