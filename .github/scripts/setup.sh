#!/bin/sh
# Downloads the development tools into .tools/, so that the machine itself only
# needs Docker, make, curl and tar. Run it with "make setup".
#
# To update a tool, change its version and its four checksums.
set -eu

NODE=26.15.0

# tool platform sha256
CHECKSUMS='
node darwin-arm64 6de622de10ad1bd66a25d6d5d9cef09aafc9b9985a79e83dfa0d52f0c93be406
node darwin-x64 4cb7bb2d4757f21159359588d340a77df31c6055af4948e0891de910474f7f06
node linux-arm64 7fee839b2ac4e5f1ed4cf56c2e484b317e9ca8e06b7829fa10ba465a98251e67
node linux-x64 a531f5c08156828506cb0db029ef0ed4c4411482a2961763bcb1408ff2dbc0c0
'

case "$(uname -s)" in
  Linux) os=linux ;;
  Darwin) os=darwin ;;
  *) echo "Use Linux, macOS, or WSL on Windows." >&2; exit 1 ;;
esac
case "$(uname -m)" in
  x86_64 | amd64) arch=x64 ;;
  aarch64 | arm64) arch=arm64 ;;
  *) echo "No tools for $(uname -m)." >&2; exit 1 ;;
esac

for command in docker curl tar; do
  command -v "$command" >/dev/null || { echo "Please install $command first." >&2; exit 1; }
done

cd "$(dirname "$0")/../.."
tools=$PWD/.tools
mkdir -p "$tools"
download=$(mktemp -d "$tools/download.XXXXXX")
trap 'rm -rf "$download"' EXIT

sha256() {
  if command -v sha256sum >/dev/null; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d' ' -f1
}

# Succeeds when this version still has to be unpacked from $download/<tool>.
fetch() {
  tool=$1 version=$2 url=$3
  [ "$(cat "$tools/$tool.version" 2>/dev/null)" != "$version" ] || return 1
  echo "Getting $tool $version"
  curl -fsSL --retry 3 -o "$download/$tool" "$url" || exit 1
  expected=$(echo "$CHECKSUMS" | sed -n "s/^$tool $os-$arch //p")
  if [ -z "$expected" ] || [ "$(sha256 "$download/$tool")" != "$expected" ]; then
    echo "The checksum of $tool is wrong, so it was not installed." >&2
    exit 1
  fi
}
done_with() { echo "$2" >"$tools/$1.version"; }

unpack() {
  rm -rf "${tools:?}/$1"
  mkdir "$tools/$1"
  tar -xzf "$download/$1" -C "$tools/$1" --strip-components=1
}

if fetch node $NODE "https://nodejs.org/dist/v$NODE/node-v$NODE-$os-$arch.tar.gz"; then
  unpack node
  done_with node $NODE
fi
