import json
import struct
import sys
import zipfile

root = sys.argv[1]


def macho_arch(data: bytes) -> str:
    magic = data[:4]
    if magic == b'\xcf\xfa\xed\xfe' or magic == b'\xce\xfa\xed\xfe':
        cputype = struct.unpack('<I', data[4:8])[0]
        if cputype == 0x01000007:
            return 'x86_64'
        if cputype == 0x0100000C:
            return 'arm64'
        return f'unknown({cputype})'
    return f'not-macho({magic.hex()})'


for arch in ('x64', 'arm64'):
    path = f'{root}\\release\\悦耳之声-1.4.0-mac-{arch}.zip'
    z = zipfile.ZipFile(path)
    main = z.read('悦耳之声.app/Contents/MacOS/YueErZhiSheng')
    framework = z.read(
        '悦耳之声.app/Contents/Frameworks/Electron Framework.framework/Versions/A/Electron Framework'
    )
    print(arch, 'main:', macho_arch(main), 'framework:', macho_arch(framework))

    asar = z.read('悦耳之声.app/Contents/Resources/app.asar')
    header_size = struct.unpack('<I', asar[12:16])[0]
    header = json.loads(asar[16:16 + header_size].decode('utf-8'))
    # ASAR pads the JSON header to a 4-byte boundary.
    data_base = 16 + header_size + (4 - header_size % 4) % 4
    entry = header['files']['package.json']
    start = data_base + int(entry['offset'])
    package = json.loads(asar[start:start + int(entry['size'])].decode('utf-8'))
    print(' asar package:', package.get('name'), package.get('version'), package.get('main'))
    print(' asar has electron/main.js:', 'electron' in header['files'] and 'main.js' in header['files']['electron']['files'])
