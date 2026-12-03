#!/bin/sh
# Headless Chrome with software WebGL (SwiftShader) for three.js episodes. render.js adds --disable-gpu;
# this flag keeps WebGL working anyway. Use: CHROME_PATH=<this file> node engine/render.js …
exec /usr/bin/google-chrome "$@" --enable-unsafe-swiftshader
