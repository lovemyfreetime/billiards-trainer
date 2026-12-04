#!/usr/bin/env python3
"""Build self-contained Play web assets and the Android Play asset directory."""
from pathlib import Path
import argparse, hashlib, json, shutil, zipfile, re
ROOT=Path(__file__).resolve().parents[1]
FILES=['cue-play-trainer-status.js','j/index.html','join-short.js','live-together-config.js','live-together-core.js','live-together-network.js','live-together-match.js','live-together-group.js','live-together-providers.js','live-together-play.js','live-together-ui.js','play-announcements.js','play-announcements-data.js','play-recorded-audio.js','cue-chat-entry.js','play.html','shot-clock.html','play-glass.css','play-lounge.webp','play-panel-secret.webp','play-panel-pub.webp','play-panel-cards.webp','play-panel-tactical.webp','play-viewport.js','play-catalog.js','play-engine.js','play-presentation.js','play-input.js','play-training.js','play-controls.js','play-narration-data.js','play-narration.js','play-mode.js','play-mode.css','play-shot-clock.js','play-shot-clock-ui.js','play-shot-clock.css','shot-clock-reference.css','shot-clock-dial.webp','shot-clock-room.webp','play-calibration.js','play-calibration.html','experience-menu.js','experience-menu.css','local-session.js','local-session.css','app-display.js','app-display.css','app-updates.js','tournament.html','tournament-engine.js','tournament-ui.js','tournament.css','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/play-experience-v1.webp','icons/trainer-original-execute-v2.svg','icons/shot-clock-logo.svg','local-host/player.html','local-host/player.js','local-host/player.css','live-session.css','live-session-config.js','live-session.js','live-host-relay.js','live-handoff.js','live-connect.html','live-connect.js','live-session-worker/worker.mjs','live-session-ui.js','live-play.js','live-join.html','live-join.js','vendor/qrcode-generator-1.4.4/qrcode.js','vendor/qrcode-generator-1.4.4/LICENSE']
def build(out):
 out.mkdir(parents=True,exist_ok=True)
 files=FILES+[str(p.relative_to(ROOT)) for p in sorted((ROOT/'play-game-images').glob('*.webp'))]+['app-viewport.js','play-audio/scripts.json','play-audio/announcements.json']+[str(p.relative_to(ROOT)) for p in sorted((ROOT/'play-audio').glob('*.mp3'))]
 for name in files:
  src=ROOT/name
  if not src.is_file(): raise FileNotFoundError(name)
  target=out/name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(src,target)
 # Offline Play has its own entry point; Trainer and Zen remain separate apps.
 (out/'index.html').write_text('<!doctype html><meta charset="utf-8"><title>Billiards Play</title><meta http-equiv="refresh" content="0;url=play.html"><a href="play.html">Open Billiards Play</a>')
 for page in ['play.html','shot-clock.html']:
  p=out/page;p.write_text(p.read_text().replace('<link rel="manifest" href="./manifest.webmanifest">','').replace('<body>', '<body><script>window.BilliardsOfflinePlay=true;</script>',1))
 (out/'README.txt').write_text('Billiards Play — Offline\n\nExtract the entire folder and open play.html. All 20 real-table games, Tournament Play, drill tracking, shot clock and calibration are included. No internet is needed. Browser storage availability under file URLs varies by browser: use the Android Play app or existing Windows Local Host for reliable saves and private player connections. This web package cannot create a hotspot or supply offline speech recognition. Android Play uses an available on-device speech service; it never switches to cloud recognition. Trainer and Zen are separate packages.\n')
 manifest={name:hashlib.sha256((out/name).read_bytes()).hexdigest() for name in files}
 (out/'offline-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
 return manifest
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--android',action='store_true');parser.add_argument('--output');args=parser.parse_args()
 if args.android:
  folder=ROOT/'android-wrapper/app/build/generated/playAssets/play';build(folder);print(folder)
 else:
  import tempfile
  target=Path(args.output) if args.output else ROOT/'downloads/Billiards-Play-Offline.zip'
  target.parent.mkdir(parents=True,exist_ok=True)
  with tempfile.TemporaryDirectory() as temp:
   folder=Path(temp);manifest=build(folder)
   with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as z:
    for p in sorted(folder.rglob('*')):
     if p.is_file():z.write(p,'Billiards-Play/'+str(p.relative_to(folder)))
  print(f'{target} ({len(manifest)} bundled assets)')
