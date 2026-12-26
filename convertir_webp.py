from pathlib import Path
from PIL import Image

carpeta = Path("public/avatares")
convertidos = 0
peso_original = 0
peso_nuevo = 0

for archivo in carpeta.glob("*.png"):
    with Image.open(archivo) as img:
        destino = archivo.with_suffix(".webp")
        img.save(destino, "WEBP", quality=85, method=6)

    peso_original += archivo.stat().st_size
    peso_nuevo += destino.stat().st_size
    convertidos += 1

print(f"\nImágenes convertidas: {convertidos}")
print(f"Peso PNG: {peso_original / 1024 / 1024:.2f} MB")
print(f"Peso WebP: {peso_nuevo / 1024 / 1024:.2f} MB")
print(f"Reducción: {(1 - peso_nuevo / peso_original) * 100:.1f}%")
print("\nLos PNG originales se conservaron.")