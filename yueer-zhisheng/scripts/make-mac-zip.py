#!/usr/bin/env python3
"""Build an unsigned macOS .app.zip from the official Electron darwin zip.

electron-builder refuses to build macOS targets on Windows, but an Electron
app is just the official runtime plus `app.asar`. This script rewrites the zip
entry names/Info.plist and preserves the framework symlinks, so the resulting
zip can be extracted on a Mac and launched after clearing quarantine.

Usage:
  python scripts/make-mac-zip.py --electron <zip> --app-asar <asar> \
      --icon <icns> --out <zip> --version 1.3.0
"""
from __future__ import annotations

import argparse
import plistlib
import zipfile
import zlib

APP_NAME = '悦耳之声'
EXECUTABLE = 'YueErZhiSheng'
BUNDLE_ID = 'com.yueerzhisheng.app'


def build(electron_zip: str, app_asar: str, icon: str, out_zip: str, version: str) -> None:
    with open(app_asar, 'rb') as handle:
        asar_bytes = handle.read()
    with open(icon, 'rb') as handle:
        icon_bytes = handle.read()

    source = zipfile.ZipFile(electron_zip)
    target = zipfile.ZipFile(out_zip, 'w', zipfile.ZIP_DEFLATED, compresslevel=6)

    renamed = 0
    symlinks = 0
    for info in source.infolist():
        name = info.filename
        data = source.read(info)
        mode = (info.external_attr >> 16) & 0xFFFF
        is_symlink = (mode & 0o170000) == 0o120000

        if name == 'Electron.app/Contents/Info.plist':
            plist = plistlib.loads(data)
            plist['CFBundleExecutable'] = EXECUTABLE
            plist['CFBundleName'] = APP_NAME
            plist['CFBundleDisplayName'] = APP_NAME
            plist['CFBundleIdentifier'] = BUNDLE_ID
            plist['CFBundleIconFile'] = 'icon.icns'
            plist['CFBundleShortVersionString'] = version
            plist['CFBundleVersion'] = version
            data = plistlib.dumps(plist, fmt=plistlib.FMT_XML, sort_keys=False)
            mode = 0o644
            is_symlink = False

        if name == 'Electron.app/Contents/MacOS/Electron':
            name = f'{APP_NAME}.app/Contents/MacOS/{EXECUTABLE}'
            renamed += 1
        elif name.startswith('Electron.app/'):
            name = f'{APP_NAME}.app/' + name[len('Electron.app/'):]

        zinfo = zipfile.ZipInfo(name)
        zinfo.compress_type = zipfile.ZIP_DEFLATED
        if is_symlink:
            symlinks += 1
            zinfo.create_system = 3
            zinfo.external_attr = (0o120777 << 16) | 0x20
        else:
            zinfo.create_system = 3
            zinfo.external_attr = ((mode or 0o644) << 16) | 0x20
        zinfo.date_time = info.date_time
        target.writestr(zinfo, data)

        if name.endswith('.app/Contents/Resources/electron.icns'):
            pass

    # Drop our app next to Electron's default app; app.asar takes precedence.
    for name in (f'{APP_NAME}.app/Contents/Resources/app.asar',):
        zinfo = zipfile.ZipInfo(name)
        zinfo.compress_type = zipfile.ZIP_DEFLATED
        zinfo.create_system = 3
        zinfo.external_attr = (0o644 << 16) | 0x20
        target.writestr(zinfo, asar_bytes)

    icon_entry = f'{APP_NAME}.app/Contents/Resources/icon.icns'
    zinfo = zipfile.ZipInfo(icon_entry)
    zinfo.compress_type = zipfile.ZIP_DEFLATED
    zinfo.create_system = 3
    zinfo.external_attr = (0o644 << 16) | 0x20
    target.writestr(zinfo, icon_bytes)

    target.close()
    source.close()
    print(f'built {out_zip}: renamed={renamed} symlinks={symlinks} asar={len(asar_bytes)} icon={len(icon_bytes)}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--electron', required=True)
    parser.add_argument('--app-asar', required=True)
    parser.add_argument('--icon', required=True)
    parser.add_argument('--out', required=True)
    parser.add_argument('--version', required=True)
    args = parser.parse_args()
    build(args.electron, args.app_asar, args.icon, args.out, args.version)
