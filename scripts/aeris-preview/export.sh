#!/bin/sh
# Build from Aeris UI with Band 11 card layouts and SliderDialog. Activate Emscripten and set LVGL_DIR.
set -eu

if [ "$#" -ne 1 ]; then
  echo "Usage: LVGL_DIR=/path/to/lvgl sh $0 /path/to/Aeris-UI" >&2
  exit 2
fi

script_dir=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
aeris=$(CDPATH='' cd -- "$1" && pwd)
native="$aeris/devbox/native"
output="$script_dir/../../public/assets/canopus/ui-gallery"
staging=$(mktemp -d)
trap 'rm -rf "$staging"' EXIT

mkdir "$staging/devbox"
ln -s "$aeris/crates" "$staging/crates"
preview="$staging/devbox/component-previews"
mkdir -p "$preview/src"
cp "$aeris/devbox/component-previews/"Cargo.* "$preview/"
cp "$native/shell.html" "$preview/"
cp "$aeris/devbox/component-previews/src/"*.rs "$preview/src/"
cp "$script_dir/scenes.rs" "$preview/src/docs.rs"
patch --batch -s -d "$preview" -p1 < "$script_dir/upstream.patch"

build_dir="${CARGO_TARGET_DIR:-$aeris/devbox/component-previews/target}"
mkdir -p "$build_dir"
CARGO_TARGET_DIR=$(CDPATH='' cd -- "$build_dir" && pwd)
export CARGO_TARGET_DIR
export CARGO_TARGET_WASM32_UNKNOWN_EMSCRIPTEN_RUSTFLAGS="${CARGO_TARGET_WASM32_UNKNOWN_EMSCRIPTEN_RUSTFLAGS:--C panic=abort}"

native_build="$CARGO_TARGET_DIR/preview-native"
mkdir -p "$native_build"
for file in Makefile browser.c; do
  if ! cmp -s "$native/$file" "$native_build/$file"; then
    cp "$native/$file" "$native_build/$file"
  fi
done
if [ ! -e "$native_build/lvgl" ]; then
  ln -s "$(CDPATH='' cd -- "${LVGL_DIR:?Set LVGL_DIR to the LVGL source directory}" && pwd)" "$native_build/lvgl"
fi

if [ -n "${AERIS_PREVIEW_LVGL_LIB:-}" ]; then
  make -C "$native_build" browser.o
  lvgl_lib=$AERIS_PREVIEW_LVGL_LIB
else
  make -C "$native_build"
  lvgl_lib="$native_build/liblvgl.a"
fi

target=wasm32-unknown-emscripten
build_preview() {
  manifest=$1
  library=$2
  filename=$3
  shell=$4
  shift 4
  "${CARGO:-cargo}" build --locked --release --target "$target" --manifest-path "$manifest" "$@"
  "${EMCC:-emcc}" -Os -flto -sSINGLE_FILE=1 -sEXPORTED_RUNTIME_METHODS=UTF8ToString,callMain \
    -sALLOW_MEMORY_GROWTH=1 -sSTACK_SIZE=131072 --shell-file "$shell" \
    "$native_build/browser.o" "$CARGO_TARGET_DIR/$target/release/$library" "$lvgl_lib" -o "$staging/$filename"
}
build_preview "$preview/Cargo.toml" libaeris_component_previews.a component-previews.html "$preview/shell.html"
build_preview "$aeris/examples/gallery/Cargo.toml" libaeris_gallery_device.a gallery.html "$native/shell.html" --features devbox

node --input-type=module - "$aeris" "$staging" <<'JS'
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [aeris, staging] = process.argv.slice(2);
const { embedDisplays, loadDisplayProfiles, selectDisplayProfiles } =
  await import(pathToFileURL(resolve(aeris, 'devbox/native/devices.mjs')));
const radii = {
  'xiaomi-band-10-pro-3.101.043': 40,
  'xiaomi-band-11-4.100.155': 106,
  'redmi-watch': 103,
};
const profiles = selectDisplayProfiles(loadDisplayProfiles(aeris), Object.keys(radii));
for (const file of ['component-previews.html', 'gallery.html']) {
  const path = resolve(staging, file);
  writeFileSync(path, embedDisplays(readFileSync(path, 'utf8'), profiles, true));
}
const devices = profiles.map(({ id, name, width, height, safe }) => ({
  id, name, width, height, safeWidth: safe[2], radius: radii[id],
}));
writeFileSync(resolve(staging, 'devices.json'), JSON.stringify(devices, null, 2) + '\n');
JS
cp "$staging/component-previews.html" "$staging/gallery.html" "$staging/devices.json" "$output/"
