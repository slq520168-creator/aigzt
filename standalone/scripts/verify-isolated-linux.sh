#!/bin/bash
# Run the existing build/tests in a fresh, networkless Linux user namespace.
set -euo pipefail
run_mode=${1:-targeted}
case "$run_mode" in build-only|hosted-build|targeted|full) ;; *) echo 'Usage: verify-isolated-linux.sh [build-only|hosted-build|targeted|full]' >&2; exit 2 ;; esac
namespace=(--user --map-root-user --mount --pid --net --fork)
if [ "$run_mode" = hosted-build ]; then
  if [ "${GITHUB_ACTIONS:-}" != true ] || [ "$EUID" -ne 0 ]; then
    echo "hosted-build requires the approved GitHub Actions bootstrap" >&2
    exit 2
  fi
  # Configure isolation with the hosted runner's bootstrap privileges. The build
  # itself runs as UID/GID 65534 after chroot, without capabilities or network.
  namespace=(--mount --pid --net --fork)
fi
source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd -P)
node_path=$(readlink -f "$(command -v node)")
jail=$(mktemp -d)
canary=$(mktemp)
trap 'rmdir -- "$jail"; rm -f -- "$canary"; rmdir -- "$source_dir/.isolation-probe-${canary##*/}" 2>/dev/null || true' EXIT
printf 'isolation verification marker\n' >"$canary"
host_net=$(readlink /proc/self/ns/net)
unshare "${namespace[@]}" /bin/bash -s -- "$jail" "$source_dir" "$node_path" "$canary" "$host_net" "$run_mode" <<'ISOLATED'
set -euo pipefail
jail=$1; source_dir=$2; node_path=$3; canary=$4; host_net=$5; run_mode=$6
mount --make-rprivate /
mount -t tmpfs -o size=128m,nosuid,nodev tmpfs "$jail"
mkdir -p "$jail"/{usr,repo,runtime,tmp,dev}
chmod 1777 "$jail/tmp"
ln -s usr/bin "$jail/bin"
ln -s usr/lib "$jail/lib"
ln -s usr/lib64 "$jail/lib64"
mount --bind /usr "$jail/usr"
mount -o remount,bind,ro "$jail/usr"
mount --bind "$source_dir" "$jail/repo"
mount -o remount,bind,ro "$jail/repo"
touch "$jail/runtime/node" "$jail/dev/null"
mount --bind "$node_path" "$jail/runtime/node"
mount -o remount,bind,ro "$jail/runtime/node"
mount --bind /dev/null "$jail/dev/null"
test "$(readlink /proc/self/ns/net)" != "$host_net"
identity=()
if [ "$run_mode" = hosted-build ]; then
  identity=(--reuid=65534 --regid=65534 --clear-groups)
fi
chroot "$jail" /usr/bin/env -i PATH=/runtime:/usr/bin:/bin HOME=/tmp TMPDIR=/tmp CANARY="$canary" RUN_MODE="$run_mode" \
 /usr/bin/setpriv --no-new-privs --bounding-set=-all --inh-caps=-all --ambient-caps=-all "${identity[@]}" /usr/bin/timeout --kill-after=5s 120s /bin/bash -c '
  set -euo pipefail
  cd /repo
  test ! -e "$CANARY"
  test -z "${HTTPS_PROXY:-}"
  if mkdir -- "/repo/.isolation-probe-${CANARY##*/}" 2>/dev/null; then echo "Source mount is writable" >&2; exit 3; fi
  node standalone/build.mjs /tmp/worker.mjs
  node --check /tmp/worker.mjs
  if [ "$RUN_MODE" = hosted-build ]; then test "$(id -u)" -eq 65534; fi
  if [ "$RUN_MODE" = build-only ] || [ "$RUN_MODE" = hosted-build ]; then
   echo "Verified build: network namespace, hidden host canary, read-only source, no inherited proxy"
   sha256sum /tmp/worker.mjs
  elif [ "$RUN_MODE" = full ]; then
   node --test standalone/tests/*.test.cjs
  else
   node --test standalone/tests/whole-image-vision.test.cjs standalone/tests/recover-work-pointer.test.cjs standalone/tests/work-reply-receipt.test.cjs standalone/tests/admin-access-overview.test.cjs
  fi'
ISOLATED
