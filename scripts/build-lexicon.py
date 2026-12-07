"""Build the checked-in gameplay lexicon from the pinned SCOWL source archive."""
from collections import Counter
from hashlib import sha256
from itertools import combinations
import json
from pathlib import Path
import re
import sys
import tarfile

VERSION = "2020.12.07"
DIGEST = "5587667caa20c4891390c2d42dbb4d5c4c3f41bee77af1457ece3ba23fb859cc"
ROOT = Path(__file__).resolve().parents[1]
WORD = re.compile(r"[a-z]{3,6}", re.ASCII)
VOWELS = set("aeiou")


def signature(word):
    return "".join(sorted(word))


def subsets(rack, size):
    return {"".join(letters) for letters in combinations(rack, size)}


def main(archive_path):
    if sha256(archive_path.read_bytes()).hexdigest() != DIGEST:
        raise SystemExit("Unexpected SCOWL archive checksum")

    with tarfile.open(archive_path) as archive:
        prefix = f"scowl-{VERSION}/"

        def read(name):
            return archive.extractfile(prefix + name).read()

        banned = set()
        for filename in ("profane.1", "profane.3", "offensive.1", "offensive.2"):
            for word in read(f"misc/{filename}").decode("latin-1").lower().split():
                if re.fullmatch(r"[a-z]+", word):
                    banned.update(word + suffix for suffix in ("", "s", "es", "ed", "ing"))
                    if word.endswith("e"):
                        banned.update((word + "d", word[:-1] + "ing"))

        words, common = set(), set()
        pattern = re.compile(r"final/(english|american|british)-words\.(\d+)")
        for entry in archive.getnames():
            match = pattern.fullmatch(entry.removeprefix(prefix))
            if not match or int(match[2]) > 50:
                continue
            entries = {
                word for word in read(match[0]).decode("latin-1").splitlines()
                if WORD.fullmatch(word) and word not in banned
            }
            words.update(entries)
            if int(match[2]) <= 35:
                common.update(entries)

        def count_by_signature(source):
            return Counter(signature(word) for word in source)

        all_counts = count_by_signature(words)
        common_counts = count_by_signature(common)
        racks = {}
        for rack in sorted({signature(word) for word in common if len(word) == 6}):
            vowels = sum(letter in VOWELS for letter in rack)
            if not 2 <= vowels <= 3 or max(Counter(rack).values()) > 2:
                continue
            short_counts = [
                sum(common_counts[key] for key in subsets(rack, size)) for size in (3, 4)
            ]
            total = sum(all_counts[key] for size in range(3, 7) for key in subsets(rack, size))
            racks[rack] = [*short_counts, total]

        data = {
            "source": f"SCOWL {VERSION} (Kevin Atkinson), see /licenses/scowl.txt",
            "words": "\n".join(sorted(words)).upper(),
            "racks": {key.upper(): value for key, value in racks.items()},
        }
        output = ROOT / "src/game/data/lexicon.json"
        output.write_text(json.dumps(data, separators=(",", ":")) + "\n", encoding="utf-8")
        license_path = ROOT / "public/licenses/scowl.txt"
        license_path.parent.mkdir(exist_ok=True)
        license_path.write_bytes(read("Copyright"))

    print("Words by length:", dict(sorted(Counter(map(len, words)).items())))
    print("Balanced common-word signatures:", len(racks))
    for name, counts in zip(("Common 3", "Common 4", "Total"), zip(*racks.values())):
        ordered = sorted(counts)
        print(name, "quartiles:", [ordered[int((len(ordered) - 1) * p)] for p in (0, .25, .5, .75, 1)])
    for threes, fours, total in ((3, 2, 14), (4, 3, 18), (5, 4, 22)):
        print((threes, fours, total), sum(a >= threes and b >= fours and c >= total for a, b, c in racks.values()))


if __name__ == "__main__":
    main(Path(sys.argv[1]))
