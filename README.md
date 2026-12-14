# Patch a Cell — a toy simulator

DNA is a string. Matching letters are the search function. A circular DNA
template is a patch file. A T cell is a process you reprogram to recognize a
badge on a cancer cell.

**Toy only:** synthetic strings, made-up numbers, no models run, no wet lab,
no medical claims, not a protocol. Written for a CS undergrad who knows
strings/bits/search/tests and zero biology: CS picture first, biology name second.

Live demo (Boat): https://box-node-5397409da7045901-8000.on.boat.dev/
Mirror (GitHub Pages): https://zozo123.github.io/circular-dna-tcell-sim/

Run locally: `python3 -m http.server 8000` then open http://127.0.0.1:8000/

Sections: 60-second primer · matching letters · homology arms as patch
context · the circle (cut → dock → copy → repair) · new sensor/badge ·
right sizes + 4^n library math · e2e loop simulator · experiment as test
suite · model architecture blueprint (not run) · final architecture,
glossary, sources/honesty.

Sources: Kano Therapeutics + Addgene GlobeNewswire 14 Dec 2026 (company
claims, research-use-only cssDNA), genome.gov base-pair glossary. Simplified
possible mechanism; exact cssDNA fate in T cells still being investigated.
Original diagrams only.
