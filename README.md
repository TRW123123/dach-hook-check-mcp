# DACH Shortform Hook- & Sprechbarkeits-Check (MCP-Server)

Kostenloser, deterministischer Remote-MCP-Server für deutschsprachige Shortform-Video-Hooks und Skripte (TikTok, Instagram Reels, YouTube Shorts).

- **Endpoint:** `https://hook-mcp.ki-automatisieren.de/mcp` (Streamable HTTP, JSON-RPC 2.0)
- **Registry-Name:** `de.ki-automatisieren/dach-hook-check`
- **Browser-Version:** https://studio.ki-automatisieren.de/hook-check
- **Studio-Übersicht:** https://studio.ki-automatisieren.de/studio
- **Datenschutz:** 0 € LLM-Kosten, 0 Speicherung, 0 Logging von Eingabetexten.

## Tools

| Tool | Zweck |
|---|---|
| `check_dach_hook` | Prüft Hook und optionales Kurzvideo-Skript deterministisch auf 3-Sekunden-Einstieg, Sprechbarkeit (Gedankenstriche, hängende Bindestriche, Ausrufezeichen, Kommazahlen, Verbinder-Tics, Anrede-Drift), Floskel-Killer und erkannte Hook-Mechaniken gegen DACH-Referenzwerte. |
| `get_dach_hook_benchmarks` | Liefert die verifizierten DACH-Referenz-Benchmarks aus dem Content-Studio-Bestand (2.997 DE-Referenzen, 2.239 Ausreißer Faktor ≥ 3, Plattformverteilung, Hook-Mechaniken). |
