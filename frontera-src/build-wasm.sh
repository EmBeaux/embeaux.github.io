#!/usr/bin/env bash
# Activate emsdk first. From the site root run
#   bash frontera-src/build-wasm.sh /path/to/Frontera-native
set -euo pipefail
src=$(cd "$(dirname "$0")" && pwd)
native=$(cd "${1:?Pass the native Frontera checkout}" && pwd)
out="$src/../public/frontera"
command -v em++ >/dev/null
work=$(mktemp -d "${TMPDIR:-/tmp}/frontera-web.XXXXXXXX")
echo "Using scratch directory $work"

# Only model bounds are needed here. Generate them from the same Marches GLBs
# used to render the buildings. Keep the order synchronized with the web UI.
python3 -B - "$native/assets/frontera/marches" > "$work/marches_bounds.inc" <<'PY'
import json, pathlib, struct, sys
for name in ('croft', 'weaver', 'inn', 'smithy', 'watch', 'chapel', 'hovel'):
    path = pathlib.Path(sys.argv[1]) / (name + '.glb')
    with path.open('rb') as stream:
        magic, version, _, size, chunk = struct.unpack('<4sIII4s', stream.read(20))
        if (magic, version, chunk) != (b'glTF', 2, b'JSON'):
            raise ValueError(f'Expected a GLB 2 model at {path}')
        data = json.loads(stream.read(size))
    positions = [data['accessors'][p['attributes']['POSITION']]
                 for mesh in data['meshes'] for p in mesh['primitives']]
    lo = [min(a['min'][i] for a in positions) for i in range(3)]
    hi = [max(a['max'][i] for a in positions) for i in range(3)]
    values = [(lo[0]+hi[0])/2, (lo[2]+hi[2])/2, hi[1]-lo[1]]
    print('{"' + path.name + '", ' + ', '.join(f'{v:.10e}f' for v in values) + '},')
PY

cd "$native/src"
units=(world/*.cpp world/settlement/*.cpp world/terrain/*.cpp world/territory/*.cpp
       village/residents/routine.cpp village/navigation/{navigation,route_planning}.cpp)
EMCC_CORES=${EMCC_CORES:-6} em++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -ffp-contract=off -I. -I"$work" \
    "$src/bridge.cpp" "${units[@]}" --no-entry -sMODULARIZE=1 -sEXPORT_ES6=1 \
    -sEXPORT_NAME=createIsland -sALLOW_MEMORY_GROWTH=1 -sSTACK_SIZE=4194304 \
    -sFILESYSTEM=0 -sENVIRONMENT=web,worker -o "$work/island.js"
mkdir -p "$out"
cp "$work/island.js" "$work/island.wasm" "$out/"
echo "Built $out/island.js and $out/island.wasm"
