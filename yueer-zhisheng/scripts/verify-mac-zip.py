import plistlib
import sys
import zipfile

root = sys.argv[1]
for arch in ('x64', 'arm64'):
    path = f'{root}\\release\\悦耳之声-1.4.0-mac-{arch}.zip'
    z = zipfile.ZipFile(path)
    bad = z.testzip()
    names = z.namelist()
    print(arch, 'entries', len(names), 'testzip', bad)
    print(' top:', names[0])
    plist = plistlib.loads(z.read('悦耳之声.app/Contents/Info.plist'))
    print(
        ' bundle:',
        plist.get('CFBundleExecutable'),
        plist.get('CFBundleIdentifier'),
        plist.get('CFBundleDisplayName'),
        plist.get('CFBundleShortVersionString'),
        plist.get('CFBundleIconFile'),
    )
    for name in (
        '悦耳之声.app/Contents/MacOS/YueErZhiSheng',
        '悦耳之声.app/Contents/Resources/app.asar',
        '悦耳之声.app/Contents/Resources/icon.icns',
    ):
        info = z.getinfo(name)
        print(' ', name, 'size', info.file_size, 'mode', oct((info.external_attr >> 16) & 0o777))
    links = [i.filename for i in z.infolist() if ((i.external_attr >> 16) & 0o170000) == 0o120000]
    print(' symlinks', len(links), links[:3])
