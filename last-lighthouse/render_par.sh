#!/bin/bash
# usage: render_par.sh LIST LANES [ids...]  -- shots padded 0.25s for crossfades; skips shots already marked .ok
LIST=$1; LANES=${2:-3}; shift 2; END=754.25; mkdir -p seg
one() { id=$1 shot=$2 s=$3 e=$4
  [ -f seg/$id.ok ] && return
  a=$(python3 -c "print(max(0,$s-0.25))"); b=$(python3 -c "print(min($END,$e+0.25))")
  node render.js "$shot" video $a $b seg/$id.mp4 24 2>&1 | grep -v "GPU stall" | tail -2 > seg/$id.log && [ -s seg/$id.mp4 ] && ! grep -qi error seg/$id.log && touch seg/$id.ok
  echo "done $id $(date +%T)"; }
export -f one; export END
if [ $# -gt 0 ]; then grep -wE "^($(IFS='|'; echo "$*"))" $LIST; else cat $LIST; fi | xargs -P $LANES -L 1 bash -c 'one "$@"' _
