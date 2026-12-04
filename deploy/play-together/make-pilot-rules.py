#!/usr/bin/env python3
"""Produce a locked, expiring field-pilot rule and URL outside the repo."""
import argparse
import json
import secrets
from datetime import datetime, timedelta, timezone
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('target', type=Path)
parser.add_argument('--days', type=int, default=7, choices=range(1, 15))
args = parser.parse_args()
folder = args.target
folder.mkdir(mode=0o700, parents=True, exist_ok=False)
key = secrets.token_urlsafe(16)
expires = datetime.now(timezone.utc) + timedelta(days=args.days)
allowed = (
    f"auth != null && auth.token.firebase.sign_in_provider === 'anonymous' && "
    f"now < {int(expires.timestamp() * 1000)} && "
    "$room.matches(/^[A-Za-z0-9_-]{43}$/)"
)
owner = allowed + " && auth.uid === $uid && $connection.matches(/^[A-Za-z0-9_-]{22}$/)"
rules = {'rules': {
    '.read': False, '.write': False,
    'cuePlayPilot': {key: {'$room': {'mail': {'.read': allowed, '$uid': {'$connection': {
        '.write': owner + ' && !newData.exists()',
        '$slot': {
            '.write': owner + r" && $slot.matches(/^p([0-9]|1[0-5])$/)",
            '.validate': r"newData.isString() && newData.val().length <= 56000 && newData.val().matches(/^[pz][A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$/)"
        }
    }}}}}}
}}
rules_file = folder / 'rules.json'
rules_file.touch(mode=0o600)
rules_file.write_text(json.dumps(rules, indent=2) + '\n')
standby = folder / 'firestore.rules'
standby.touch(mode=0o600)
template = Path(__file__).with_name('firestore.rules.template').read_text()
standby.write_text(template.replace('@GRANT@', key).replace('@EXPIRES_MS@', str(int(expires.timestamp() * 1000))))
launch_file = folder / 'link.txt'
launch_file.touch(mode=0o600)
launch_file.write_text('https://lovemyfreetime.github.io/billiards-trainer/?train=1#cueplay=' + key + '\n')
print(expires.strftime('%Y-%m-%d %H:%M UTC'))
