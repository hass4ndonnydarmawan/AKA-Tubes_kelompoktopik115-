import csv
import json
import re
from pathlib import Path

INPUT_CSV = Path("tourism_with_id.csv")
OUTPUT_JS = Path("data.js")
KATA_KUNCI_UJI = ["parkir", "penginapan", "toilet", "musala", "mushola", "wifi", "tiket"]


def bersihkan_teks(teks: str, lowercase: bool = False) -> str:
    """Merapikan spasi/newline berlebih dan menormalisasi huruf kecil bila diminta."""
    if not teks:
        return ""
    hasil = re.sub(r"\s+", " ", teks).strip()
    return hasil.lower() if lowercase else hasil


def main() -> None:
    data_wisata = []
    hitung_kata = {k: 0 for k in KATA_KUNCI_UJI}

    with INPUT_CSV.open("r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            nama = bersihkan_teks(row.get("Place_Name") or "")
            kategori = bersihkan_teks(row.get("Category") or "")
            kota = bersihkan_teks(row.get("City") or "")
            deskripsi = bersihkan_teks(row.get("Description") or "", lowercase=True)

            if not nama or not deskripsi:
                continue

            for k in KATA_KUNCI_UJI:
                hitung_kata[k] += deskripsi.count(k)

            data_wisata.append({
                "nama": nama,
                "kategori": kategori,
                "kota": kota,
                "description": deskripsi,
            })

    konten = (
        "// Data destinasi wisata bersih dari tourism_with_id.csv\n"
        f"const DATA_WISATA = {json.dumps(data_wisata, ensure_ascii=False)};\n"
    )
    OUTPUT_JS.write_text(konten, encoding="utf-8")

    print(f"Total destinasi: {len(data_wisata)} | Ukuran data.js: {OUTPUT_JS.stat().st_size / 1024:.1f} KB")
    print("Kemunculan kata kunci:", hitung_kata)


if __name__ == "__main__":
    main()