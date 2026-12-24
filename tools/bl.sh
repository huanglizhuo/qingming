#!/bin/sh
# Blender with the project-local profile (keeps the user's own Blender settings untouched)
cd "$(dirname "$0")/.." && BLENDER_USER_RESOURCES="$PWD/vendor/blender_user" exec nice -n 10 /Applications/Blender.app/Contents/MacOS/Blender -b -P "$@"
