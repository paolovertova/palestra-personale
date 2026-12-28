# Il Cervino in 3D

Come sono nati i file in `public/cervino` e `src/lib/obiettivi/cervino.json` (servono solo per rifarli):

1. `voci.py` elenca i dati di swisstopo della zona, `fondo.py alti|foto|lontano` li scarica
2. `prepara.py r|n|f|s` crea rilievo, luce fine, foto senza ombre e sentiero

Servono Python con `rasterio`, `scipy` e `pillow`. Fonti: swissALTI3D e SWISSIMAGE (© swisstopo), Copernicus DEM e Sentinel-2.
