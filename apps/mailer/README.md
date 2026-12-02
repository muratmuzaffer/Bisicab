# BisiCab Mailer

Bulk email automation driven by student number ranges. Ships with 3 ready-made designs: `tanitim` (introduction), `ogrenci-indirimi` (student discount) and `etkinlik` (event).

## Setup
```bash
npm install                      # in the repo root
cp apps/mailer/.env.example apps/mailer/.env   # fill in the SMTP details
```

## Usage (from inside apps/mailer)
```bash
npm run preview                                    # writes the designs to preview/ as HTML
npm run check-dns -- bisicab.com                   # SPF / DKIM / DMARC check
node src/send.mjs -t tanitim --test you@gmail.com  # 1 test mail to yourself
node src/send.mjs -t tanitim -r 23070002000-23070002097              # dry run (sends nothing)
node src/send.mjs -t tanitim -r 23070002000-23070002097 --live       # real send (asks you to type EVET)
```
Other options: `--domain` (default `stu.yasar.edu.tr`), `--csv list.csv` (email,name columns), `--limit 30`, `--campaign name`.

If you stop with Ctrl+C or the daily limit is reached, run the **same command** again: addresses that already received this campaign are skipped (`data/sent-log.jsonl`).
Add anyone who asks to stop getting mail to `data/suppression.txt`; they will never be mailed again.

## Measures against landing in spam
| Measure | Where |
|---|---|
| SPF + DKIM + DMARC on the sending domain, FROM domain matching the SMTP account | `check-dns`, `config.mjs` warning |
| A separate mail to each recipient (no BCC pile-up), unique Message-ID | `send.mjs` |
| `List-Unsubscribe` (+ One-Click) headers, an unsubscribe link in the body, a suppression list | `context.mjs` |
| Plain-text alternative (multipart/alternative) | every template |
| No remote images: the design is HTML/CSS, a healthy text/link ratio, no link shorteners | `templates/` |
| A footer with the reason for receiving, address and website | `layout.mjs` |
| 20–45 s between mails, a daily cap, retry on 4xx, auto-stop after 5 consecutive errors | `send.mjs` |
