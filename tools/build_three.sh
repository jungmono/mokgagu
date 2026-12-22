#!/bin/sh
# 3D 보기(room3d.js)용 three.js 부분 묶음 three-room.min.js 다시 만들기 — sh tools/build_three.sh
# room3d.js에서 three의 새 이름을 쓰게 되면 아래 entry.js에 보태고 다시 돌린다.
set -e
T=$(mktemp -d); cd "$T"
npm init -y >/dev/null
npm i -s three@0.187.0 esbuild@0.24.0
cat > entry.js <<'JS'
export { WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, LineSegments, BoxGeometry, PlaneGeometry, CylinderGeometry, CircleGeometry, RingGeometry,
  EdgesGeometry, MeshStandardMaterial, MeshBasicMaterial, LineBasicMaterial, CanvasTexture, TextureLoader, SRGBColorSpace, RepeatWrapping,
  HemisphereLight, DirectionalLight, PCFShadowMap, Raycaster, Vector2, Vector3, Plane, Color, DoubleSide } from 'three';
export { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
JS
npx esbuild entry.js --bundle --minify --format=iife --global-name=THREE \
  --banner:js="/* three.js r187 부분 묶음 (MIT, threejs.org) — 우리 집에 놓아 보기 3D(room3d.js)용. 만드는 법: tools/build_three.sh */" \
  --outfile=three-room.min.js
cd - >/dev/null; cp "$T/three-room.min.js" ./three-room.min.js; echo "three-room.min.js $(wc -c < three-room.min.js) bytes, gzip $(gzip -c three-room.min.js | wc -c)"
