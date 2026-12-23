import json
from pathlib import Path

PACKAGE_JSON = Path(__file__).resolve().parent / "package.json"

with PACKAGE_JSON.open("r", encoding="utf-8") as file:
    package = json.load(file)

version = package["version"].split(".")
if len(version) != 3 or not all(part.isdigit() for part in version):
    raise ValueError(f"Versión no válida: {package['version']}")

version[2] = str(int(version[2]) + 1)
package["version"] = ".".join(version)

with PACKAGE_JSON.open("w", encoding="utf-8", newline="\n") as file:
    json.dump(package, file, ensure_ascii=False, indent=2)
    file.write("\n")

print(f"Versión actualizada: {'.'.join(version)}")
