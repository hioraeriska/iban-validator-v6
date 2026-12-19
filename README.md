# Fastest Bulk IBAN Checksum Validator in Node

![Competition](https://make.fun/badge/competition/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
![Entrant](https://make.fun/badge/entrant/hioraeriska)
![Repository](https://make.fun/badge/repo/iban-validator-v6)

Single-pass asm.js pair-table IBAN validator: peeled four-character head,
digit pairs folded through a byte table, letters folded by value, spaces
skipped and ASCII case folded in place, answers written from the same heap
the input was read into. Oversize inputs fall back to a plain byte loop.

Run: `node main.ts` with `MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR`
(defaults `/input` and `/output`).
